// ML-DSA-65 with .NET's built-in cryptography (.NET 10 or later; on Linux it needs
// OpenSSL 3.5 or later, on Windows a current Windows 11). Run with: dotnet run MlDsa.cs
using System.Security.Cryptography;
using System.Text;

if (!MLDsa.IsSupported)
{
    Console.Error.WriteLine("ML-DSA is not available on this platform: check the OpenSSL or Windows version");
    return 1;
}

// Generate a key pair and publish the public key (1,952 bytes).
using MLDsa key = MLDsa.GenerateKey(MLDsaAlgorithm.MLDsa65);
byte[] published = key.ExportMLDsaPublicKey();

// The context separates signatures made for different purposes with one key.
// Signer and verifier must use the same one. At most 255 bytes.
byte[] context = Encoding.UTF8.GetBytes("example.com/release-signing/v1");
byte[] message = Encoding.UTF8.GetBytes("release 4.2.0, sha256:9f2c...");

// Sign. Signing is hedged (fresh randomness in every signature), so two signatures over
// the same message differ.
byte[] signature = key.SignData(message, context); // 3,309 bytes

// Verify, starting from the encoded public key as a receiver would.
using MLDsa publicKey = MLDsa.ImportMLDsaPublicKey(MLDsaAlgorithm.MLDsa65, published);
if (!publicKey.VerifyData(message, signature, context))
{
    Console.Error.WriteLine("signature rejected");
    return 1;
}

// A different context must fail, even with the right key and message.
byte[] other = Encoding.UTF8.GetBytes("example.com/login/v1");
if (publicKey.VerifyData(message, signature, other))
{
    Console.Error.WriteLine("signature accepted under the wrong context");
    return 1;
}

Console.WriteLine($"ML-DSA-65: public key {published.Length} bytes, signature {signature.Length} bytes, verified");
return 0;
