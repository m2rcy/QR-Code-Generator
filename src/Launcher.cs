using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

namespace QrStudioLauncher
{
    internal static class Program
    {
        [STAThread]
        private static void Main()
        {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            string indexPath = Path.Combine(baseDir, "index.html");

            if (!File.Exists(indexPath))
            {
                MessageBox.Show(
                    "Could not find index.html next to QrStudio.exe.\nKeep QrStudio.exe in the QrStudio project folder.",
                    "QrStudio",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return;
            }

            string fileUrl = new Uri(indexPath).AbsoluteUri;
            string profileDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "QrStudioAppProfile"
            );

            try
            {
                Directory.CreateDirectory(profileDir);
            }
            catch
            {
                // Ignore if already exists or restricted; browser will handle fallback.
            }

            string[] browserCandidates = new[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Google\Chrome\Application\chrome.exe")
            };

            string browserPath = null;
            foreach (string candidate in browserCandidates)
            {
                if (!string.IsNullOrEmpty(candidate) && File.Exists(candidate))
                {
                    browserPath = candidate;
                    break;
                }
            }

            if (browserPath != null)
            {
                string args = string.Format(
                    "--app=\"{0}\" --user-data-dir=\"{1}\" --window-size=980,580 --window-position=220,120 --no-first-run --disable-extensions",
                    fileUrl,
                    profileDir
                );

                Process.Start(new ProcessStartInfo
                {
                    FileName = browserPath,
                    Arguments = args,
                    UseShellExecute = false
                });
            }
            else
            {
                Process.Start(new ProcessStartInfo
                {
                    FileName = fileUrl,
                    UseShellExecute = true
                });
            }
        }
    }
}
