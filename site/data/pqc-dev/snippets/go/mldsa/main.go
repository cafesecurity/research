// ML-DSA-65 with the Go standard library (crypto/mldsa, Go 1.27 or later).
package main

import (
	"crypto/mldsa"
	"fmt"
	"log"
)

func main() {
	// Generate a key pair. priv.Bytes() is the 32-byte seed: store that, not an expanded key.
	priv, err := mldsa.GenerateKey(mldsa.MLDSA65())
	if err != nil {
		log.Fatal(err)
	}
	publicKey := priv.PublicKey().Bytes() // 1,952 bytes, safe to publish

	// The context string separates signatures made for different purposes with one key.
	// Signer and verifier must use the same one. At most 255 bytes.
	opts := &mldsa.Options{Context: "example.com/release-signing/v1"}
	message := []byte("release 4.2.0, sha256:9f2c...")

	// Sign. The default is hedged signing (fresh randomness in every signature), so two
	// signatures over the same message differ. Keep it unless a protocol demands otherwise.
	signature, err := priv.Sign(nil, message, opts) // 3,309 bytes
	if err != nil {
		log.Fatal(err)
	}

	// Verify, starting from the encoded public key as a receiver would.
	pub, err := mldsa.NewPublicKey(mldsa.MLDSA65(), publicKey)
	if err != nil {
		log.Fatal(err)
	}
	if err := mldsa.Verify(pub, message, signature, opts); err != nil {
		log.Fatal("signature rejected: ", err)
	}

	// A different context must fail, even with the right key and message.
	other := &mldsa.Options{Context: "example.com/login/v1"}
	if mldsa.Verify(pub, message, signature, other) == nil {
		log.Fatal("signature accepted under the wrong context")
	}
	fmt.Printf("ML-DSA-65: public key %d bytes, signature %d bytes, verified\n",
		len(publicKey), len(signature))
}
