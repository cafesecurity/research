// ML-KEM-768 with the Go standard library (crypto/mlkem, Go 1.24 or later).
// Alice publishes an encapsulation key; Bob uses it to agree a 32-byte secret with her.
package main

import (
	"bytes"
	"crypto/mlkem"
	"fmt"
	"log"
)

func main() {
	// Alice: generate a key pair. Keep dk secret; dk.Bytes() is the 64-byte seed to store.
	dk, err := mlkem.GenerateKey768()
	if err != nil {
		log.Fatal(err)
	}
	encapsulationKey := dk.EncapsulationKey().Bytes() // 1,184 bytes, safe to publish

	// Bob: parse Alice's key (this checks it, as FIPS 203 requires) and encapsulate.
	ek, err := mlkem.NewEncapsulationKey768(encapsulationKey)
	if err != nil {
		log.Fatal(err)
	}
	bobSecret, ciphertext := ek.Encapsulate() // 32-byte secret, 1,088-byte ciphertext

	// Alice: decapsulate. An error means the ciphertext has the wrong length, nothing more:
	// a ciphertext that was tampered with still returns a secret, just not Bob's.
	aliceSecret, err := dk.Decapsulate(ciphertext)
	if err != nil {
		log.Fatal(err)
	}

	if !bytes.Equal(aliceSecret, bobSecret) {
		log.Fatal("secrets differ")
	}
	// Do not use the secret directly as a key. Feed it to a key derivation function
	// (HKDF) together with the context of your protocol, or use HPKE or TLS instead.
	fmt.Printf("ML-KEM-768: key %d bytes, ciphertext %d bytes, shared secret %d bytes\n",
		len(encapsulationKey), len(ciphertext), len(aliceSecret))
}
