// Interoperability harness, C# side. ../interop.sh drives it and explains the phases.
// Usage: dotnet run Interop.cs -- make|use|finish DIR ME OTHER...
using System.Security.Cryptography;
using System.Text;

string phase = args[0], dir = args[1], me = args[2];
string[] others = args[3..];
byte[] message = Encoding.UTF8.GetBytes("interop test message");
byte[] context = Encoding.UTF8.GetBytes("example.com/interop/v1");

byte[] Read(params string[] parts) => File.ReadAllBytes(Path.Combine([dir, .. parts]));
void Write(string name, byte[] data) => File.WriteAllBytes(Path.Combine(dir, me, name), data);
void Report(string test, string from, string to, bool ok) =>
    Console.WriteLine($"{test} {from} {to} {(ok ? "ok" : "FAIL")}");

switch (phase)
{
    case "make":
    {
        Directory.CreateDirectory(Path.Combine(dir, me));
        using MLKem kem = MLKem.ImportPrivateSeed(MLKemAlgorithm.MLKem768, Read("seed.kem"));
        Write("kem.pub", kem.ExportEncapsulationKey());
        using MLDsa dsa = MLDsa.ImportMLDsaPrivateSeed(MLDsaAlgorithm.MLDsa65, Read("seed.dsa"));
        Write("dsa.pub", dsa.ExportMLDsaPublicKey());
        Write("dsa.sig", dsa.SignData(message, context));
        Write("dsa.sig0", dsa.SignData(message));
        Write("from-seed-kem", []);
        Write("from-seed-dsa", []);
        break;
    }
    case "use":
        foreach (string other in others)
        {
            using MLKem theirKem = MLKem.ImportEncapsulationKey(MLKemAlgorithm.MLKem768, Read(other, "kem.pub"));
            theirKem.Encapsulate(out byte[] ciphertext, out byte[] secret);
            Write($"kem-to-{other}.ct", ciphertext);
            Write($"kem-to-{other}.ss", secret);
            using MLDsa theirDsa = MLDsa.ImportMLDsaPublicKey(MLDsaAlgorithm.MLDsa65, Read(other, "dsa.pub"));
            if (File.Exists(Path.Combine(dir, other, "dsa.sig")))
            {
                Report("dsa-context", other, me, theirDsa.VerifyData(message, Read(other, "dsa.sig"), context));
            }
            Report("dsa-no-context", other, me, theirDsa.VerifyData(message, Read(other, "dsa.sig0")));
        }
        break;
    case "finish":
    {
        using MLKem kem = MLKem.ImportPrivateSeed(MLKemAlgorithm.MLKem768, Read("seed.kem"));
        foreach (string other in others)
        {
            byte[] secret = kem.Decapsulate(Read(other, $"kem-to-{me}.ct"));
            Report("kem", other, me, CryptographicOperations.FixedTimeEquals(secret, Read(other, $"kem-to-{me}.ss")));
        }
        break;
    }
    default:
        Console.Error.WriteLine("usage: dotnet run Interop.cs -- make|use|finish DIR ME OTHER...");
        return 2;
}
return 0;
