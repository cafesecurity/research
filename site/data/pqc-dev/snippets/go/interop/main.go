// Interoperability harness, Go side. ../../interop.sh drives it and explains the phases.
// Usage: go run ./interop make|use|finish DIR ME OTHER...
package main

import (
	"bytes"
	"crypto/hpke"
	"crypto/mldsa"
	"crypto/mlkem"
	"fmt"
	"log"
	"os"
	"path/filepath"
)

var (
	message   = []byte("interop test message")
	plaintext = []byte("interop plaintext")
	info      = []byte("example.com/interop/hpke/v1")
	withCtx   = &mldsa.Options{Context: "example.com/interop/v1"}
	dir, me   string
)

func read(parts ...string) []byte {
	data, err := os.ReadFile(filepath.Join(append([]string{dir}, parts...)...))
	if err != nil {
		log.Fatal(err)
	}
	return data
}

func exists(parts ...string) bool {
	_, err := os.Stat(filepath.Join(append([]string{dir}, parts...)...))
	return err == nil
}

func write(name string, data []byte) {
	if err := os.WriteFile(filepath.Join(dir, me, name), data, 0o600); err != nil {
		log.Fatal(err)
	}
}

func report(test, from, to string, ok bool) {
	result := "ok"
	if !ok {
		result = "FAIL"
	}
	fmt.Println(test, from, to, result)
}

func must[T any](value T, err error) T {
	if err != nil {
		log.Fatal(err)
	}
	return value
}

func main() {
	if len(os.Args) < 4 {
		log.Fatal("usage: interop make|use|finish DIR ME OTHER...")
	}
	phase := os.Args[1]
	dir, me = os.Args[2], os.Args[3]
	others := os.Args[4:]
	suite := hpke.MLKEM768X25519()

	switch phase {
	case "make":
		if err := os.MkdirAll(filepath.Join(dir, me), 0o700); err != nil {
			log.Fatal(err)
		}
		kem := must(mlkem.NewDecapsulationKey768(read("seed.kem")))
		write("kem.pub", kem.EncapsulationKey().Bytes())
		dsa := must(mldsa.NewPrivateKey(mldsa.MLDSA65(), read("seed.dsa")))
		write("dsa.pub", dsa.PublicKey().Bytes())
		write("dsa.sig", must(dsa.Sign(nil, message, withCtx)))
		write("dsa.sig0", must(dsa.Sign(nil, message, &mldsa.Options{})))
		write("from-seed-kem", nil)
		write("from-seed-dsa", nil)
		recipient := must(suite.GenerateKey())
		write("hpke.priv", must(recipient.Bytes()))
		write("hpke.pub", recipient.PublicKey().Bytes())
	case "use":
		for _, other := range others {
			ek := must(mlkem.NewEncapsulationKey768(read(other, "kem.pub")))
			secret, ciphertext := ek.Encapsulate()
			write("kem-to-"+other+".ct", ciphertext)
			write("kem-to-"+other+".ss", secret)
			pub := must(mldsa.NewPublicKey(mldsa.MLDSA65(), read(other, "dsa.pub")))
			if exists(other, "dsa.sig") {
				report("dsa-context", other, me,
					mldsa.Verify(pub, message, read(other, "dsa.sig"), withCtx) == nil)
			}
			report("dsa-no-context", other, me,
				mldsa.Verify(pub, message, read(other, "dsa.sig0"), &mldsa.Options{}) == nil)
			if exists(other, "hpke.pub") {
				to := must(suite.NewPublicKey(read(other, "hpke.pub")))
				sealed := must(hpke.Seal(to, hpke.HKDFSHA256(), hpke.AES256GCM(), info, plaintext))
				write("hpke-to-"+other+".bin", sealed)
			}
		}
	case "finish":
		kem := must(mlkem.NewDecapsulationKey768(read("seed.kem")))
		recipient := must(suite.NewPrivateKey(read(me, "hpke.priv")))
		for _, other := range others {
			secret, err := kem.Decapsulate(read(other, "kem-to-"+me+".ct"))
			report("kem", other, me, err == nil && bytes.Equal(secret, read(other, "kem-to-"+me+".ss")))
			if exists(other, "hpke-to-"+me+".bin") {
				opened, err := hpke.Open(recipient, hpke.HKDFSHA256(), hpke.AES256GCM(), info,
					read(other, "hpke-to-"+me+".bin"))
				report("hpke", other, me, err == nil && bytes.Equal(opened, plaintext))
			}
		}
	default:
		log.Fatal("unknown phase ", phase)
	}
}
