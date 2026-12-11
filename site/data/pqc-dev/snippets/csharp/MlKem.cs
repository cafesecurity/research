// ML-KEM-768 with .NET's built-in cryptography (.NET 10 or later; on Linux it needs
// OpenSSL 3.5 or later, on Windows a current Windows 11). Run with: dotnet run MlKem.cs
// Alice publishes an encapsulation key; Bob uses it to agree a 32-byte secret with her.
using System.Security.Cryptography;

if (!MLKem.IsSupported)
{
    Console.Error.WriteLine("ML-KEM is not available on this platform: check the OpenSSL or Windows version");
    return 1;
}

// Alice: generate a key pair and publish the encapsulation key (1,184 bytes).
using MLKem alice = MLKem.GenerateKey(MLKemAlgorithm.MLKem768);
byte[] published = alice.ExportEncapsulationKey();

// Bob: import Alice's key and encapsulate.
using MLKem alicePublic = MLKem.ImportEncapsulationKey(MLKemAlgorithm.MLKem768, published);
alicePublic.Encapsulate(out byte[] ciphertext, out byte[] bobSecret); // 1,088 and 32 bytes

// Alice: decapsulate. A ciphertext that was tampered with does not throw here:
// it returns a secret, just not Bob's.
byte[] aliceSecret = alice.Decapsulate(ciphertext);

if (!CryptographicOperations.FixedTimeEquals(aliceSecret, bobSecret))
{
    Console.Error.WriteLine("secrets differ");
    return 1;
}

// Do not use the secret directly as a key. Feed it to a key derivation function (HKDF)
// with the context of your protocol, or use HPKE or TLS instead.
Console.WriteLine($"ML-KEM-768: key {published.Length} bytes, ciphertext {ciphertext.Length} bytes, " +
                  $"shared secret {aliceSecret.Length} bytes");
return 0;
