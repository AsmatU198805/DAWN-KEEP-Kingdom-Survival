// Dawnkeep for Windows. The whole game is packed inside this program as one page.
// It is shown in its own window by Microsoft Edge (part of Windows 10 and 11), or Chrome if Edge is missing.
// Saved games stay in %LOCALAPPDATA%\Dawnkeep. Keep that folder and page name, so saves carry over between versions.
using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

[assembly: AssemblyTitle("DAWN KEEP- Kingdom Survival")]
[assembly: AssemblyProduct("DAWN KEEP- Kingdom Survival")]
[assembly: AssemblyDescription("A 2D kingdom-building game")]
[assembly: AssemblyVersion("1.1.0.0")]

static class Launcher
{
    static string FindBrowser()
    {
        string[] roots = {
            Environment.GetEnvironmentVariable("ProgramFiles(x86)"),
            Environment.GetEnvironmentVariable("ProgramW6432"),
            Environment.GetEnvironmentVariable("ProgramFiles"),
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData)
        };
        string[] apps = { @"Microsoft\Edge\Application\msedge.exe", @"Google\Chrome\Application\chrome.exe" };
        foreach (string app in apps)
            foreach (string root in roots)
                if (!string.IsNullOrEmpty(root) && File.Exists(Path.Combine(root, app))) return Path.Combine(root, app);
        return null;
    }

    [STAThread]
    static void Main(string[] extra) // extra browser switches, for testing
    {
        try
        {
            string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Dawnkeep");
            string page = Path.Combine(dir, "Dawnkeep.html");
            Directory.CreateDirectory(dir);
            using (Stream game = Assembly.GetExecutingAssembly().GetManifestResourceStream("Dawnkeep.html"))
            using (FileStream file = File.Create(page))
                game.CopyTo(file);

            string browser = FindBrowser();
            if (browser == null) { Process.Start(page); return; } // no Edge or Chrome: use the default browser
            string args = "--app=\"" + new Uri(page).AbsoluteUri + "\" --user-data-dir=\"" + Path.Combine(dir, "profile") +
                "\" --start-maximized --no-first-run --no-default-browser-check" +
                // nothing but the game: no account sync, no add-ons, nothing left running after the window closes
                " --disable-sync --disable-extensions --disable-component-extensions-with-background-pages --disable-background-mode" +
                " --disable-features=msImplicitSignin,msEdgeStartupBoost" + string.Concat(Array.ConvertAll(extra, a => " " + a));
            Process.Start(new ProcessStartInfo(browser, args) { UseShellExecute = false });
        }
        catch (Exception e)
        {
            MessageBox.Show("DAWN KEEP could not start.\n\n" + e.Message, "DAWN KEEP- Kingdom Survival", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }
}
