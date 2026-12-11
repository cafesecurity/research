// SLH-DSA-SHA2-128s with .NET's built-in cryptography (.NET 10 or later; on Linux it needs
// OpenSSL 3.5 or later). Run with: dotnet run SlhDsa.cs
// The SlhDsa class is marked experimental in .NET 10, so its interface may still change;
// the line below accepts that for this file.
#pragma warning disable SYSLIB5006
using System.Diagnostics;
using System.Security.Cryptography;
using System.Text;

if (!SlhDsa.IsSupported)
{
    Console.Error.WriteLine("SLH-DSA is not available on this platform: check the OpenSSL or Windows version");
    return 1;
}

// Generate a key pair and publish the public key. The "s" parameter sets give the
// smallest signatures; the "f" sets sign faster.
using SlhDsa key = SlhDsa.GenerateKey(SlhDsaAlgorithm.SlhDsaSha2_128s);
byte[] published = key.ExportSlhDsaPublicKey();

byte[] context = Encoding.UTF8.GetBytes("example.com/firmware-signing/v1");
byte[] message = Encoding.UTF8.GetBytes("firmware 7.1.3, sha256:41be...");

// Sign. Expect this to take far longer than an ML-DSA signature.
var timer = Stopwatch.StartNew();
byte[] signature = key.SignData(message, context); // 7,856 bytes
long signingMs = timer.ElapsedMilliseconds;

// Verify, starting from the encoded public key as a receiver would.
using SlhDsa publicKey = SlhDsa.ImportSlhDsaPublicKey(SlhDsaAlgorithm.SlhDsaSha2_128s, published);
if (!publicKey.VerifyData(message, signature, context))
{
    Console.Error.WriteLine("signature rejected");
    return 1;
}

// A changed message must fail.
if (publicKey.VerifyData(Encoding.UTF8.GetBytes("firmware 7.1.4"), signature, context))
{
    Console.Error.WriteLine("signature accepted for another message");
    return 1;
}

Console.WriteLine($"SLH-DSA-SHA2-128s: signature {signature.Length} bytes, signed in {signingMs} ms, verified");
return 0;
