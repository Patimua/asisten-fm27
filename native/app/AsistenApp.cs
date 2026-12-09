// Asisten FM27.exe — jendela aplikasi sendiri (WebView2 = mesin Edge bawaan Windows).
// Taskbar menampilkan & mem-pin ikon Asisten, bukan Edge (jendela Edge --app selalu tampil sebagai Edge).
// Saat dibuka: menjalankan peluncur "Asisten FM27 - FM 27.1.vbs /server" (server + Teknik Oda + pengawas, tanpa jendela Edge),
// menunggu server siap, lalu membuka http://localhost:2728 di jendela ini. Hanya satu jendela: klik kedua memunculkan jendela yang ada.
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Asisten FM27")]
[assembly: AssemblyProduct("Asisten FM27")]
[assembly: AssemblyDescription("Asisten FM27 untuk Football Manager 27")]
[assembly: AssemblyCompany("Patimua")]
[assembly: AssemblyVersion("27.1.28.0")]

static class App
{
    public const string Url = "http://localhost:2728";
    public static string Dir = Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location);   // ...\native\app
    public static string Root = Path.GetFullPath(Path.Combine(Dir, "..", ".."));                  // folder Asisten

    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int cmd);
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("shell32.dll", CharSet = CharSet.Unicode)] static extern int SetCurrentProcessExplicitAppUserModelID(string id);
    public const string AppId = "Patimua.AsistenFM27";

    [STAThread]
    static int Main(string[] args)
    {
        // Tanpa AppUserModelID khusus: Windows memakai jalur exe, jadi shortcut/pin yang menunjuk exe ini menyatu dengan jendelanya.
        bool created;
        var mutex = new Mutex(true, "AsistenFM27.Jendela", out created);
        if (!created) { Activate(); return 0; }
        StartServer();
        string runtime = null;
        try { runtime = CoreWebView2Environment.GetAvailableBrowserVersionString(); } catch { }
        if (string.IsNullOrEmpty(runtime)) { WaitServer(30); Process.Start(new ProcessStartInfo(Url) { UseShellExecute = true }); return 0; }
        try { SetProcessDPIAware(); } catch { }
        Application.EnableVisualStyles();
        Application.Run(new MainWindow());
        GC.KeepAlive(mutex);
        return 0;
    }

    static void Activate()
    {
        var me = Process.GetCurrentProcess();
        foreach (var p in Process.GetProcessesByName(me.ProcessName))
            if (p.Id != me.Id && p.MainWindowHandle != IntPtr.Zero) { ShowWindow(p.MainWindowHandle, 9); SetForegroundWindow(p.MainWindowHandle); return; }
    }

    static void StartServer()
    {
        string vbs = Path.Combine(Root, "Asisten FM27 - FM 27.1.vbs");
        if (!File.Exists(vbs)) return;
        try { Process.Start(new ProcessStartInfo("wscript.exe", "\"" + vbs + "\" /server") { UseShellExecute = false, WorkingDirectory = Root }); } catch { }
    }

    public static bool WaitServer(int seconds)
    {
        var end = DateTime.Now.AddSeconds(seconds);
        while (DateTime.Now < end)
        {
            try
            {
                // 127.0.0.1, bukan "localhost": .NET mencoba IPv6 (::1) dulu, sedangkan server hanya mendengar di 127.0.0.1 →
                // setiap percobaan habis waktu dan jendela menunggu penuh 45 dtk sebelum halaman dibuka.
                var rq = (HttpWebRequest)WebRequest.Create(Url.Replace("//localhost", "//127.0.0.1") + "/api/versi"); rq.Timeout = 1500; rq.Proxy = null;
                using (var rs = (HttpWebResponse)rq.GetResponse()) if ((int)rs.StatusCode < 500) return true;
            }
            catch { }
            Thread.Sleep(500);
        }
        return false;
    }
}

class MainWindow : Form
{
    readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(6, 11, 21) };
    readonly Label wait = new Label { Dock = DockStyle.Fill, TextAlign = ContentAlignment.MiddleCenter, ForeColor = Color.FromArgb(184, 242, 48), BackColor = Color.FromArgb(6, 11, 21), Font = new Font("Segoe UI", 14f), Text = "Menyalakan Asisten FM27…" };

    public MainWindow()
    {
        Text = "Asisten FM27";
        try { Icon = Icon.ExtractAssociatedIcon(Assembly.GetExecutingAssembly().Location); } catch { }
        BackColor = Color.FromArgb(6, 11, 21);
        StartPosition = FormStartPosition.CenterScreen;
        Size = new Size(1480, 940);
        Controls.Add(web); Controls.Add(wait); wait.BringToFront();
        Load += async (s, e) => await Start();
    }

    async Task Start()
    {
        try
        {
            bool up = await Task.Run(() => App.WaitServer(45));
            if (!up) wait.Text = "Server Asisten belum menjawab. Coba tutup lalu buka lagi.";
            string data = Path.Combine(App.Root, "data", "webview2");
            var env = await CoreWebView2Environment.CreateAsync(null, data);
            await web.EnsureCoreWebView2Async(env);
            var cw = web.CoreWebView2;
            var st = cw.Settings;
            st.IsStatusBarEnabled = false;
            st.AreDefaultContextMenusEnabled = true;   // salin/tempel tetap bisa
            st.IsZoomControlEnabled = true;
            cw.DocumentTitleChanged += (s, e) => { string t = cw.DocumentTitle; Text = string.IsNullOrEmpty(t) ? "Asisten FM27" : t; };
            cw.NewWindowRequested += (s, e) => { e.Handled = true; OpenExternal(e.Uri); };
            cw.NavigationStarting += (s, e) => { if (!e.Uri.StartsWith(App.Url) && !e.Uri.StartsWith("about:") && !e.Uri.StartsWith("data:")) { e.Cancel = true; OpenExternal(e.Uri); } };
            cw.NavigationCompleted += (s, e) => { if (wait.Visible) wait.Visible = false; };
            cw.Navigate(App.Url);
        }
        catch (Exception ex)
        {
            try { Process.Start(new ProcessStartInfo(App.Url) { UseShellExecute = true }); } catch { MessageBox.Show(ex.Message, "Asisten FM27"); }
            Close();
        }
    }

    static void OpenExternal(string uri)
    {
        if (uri != null && (uri.StartsWith("https://") || uri.StartsWith("http://") || uri.StartsWith("mailto:")))
            try { Process.Start(new ProcessStartInfo(uri) { UseShellExecute = true }); } catch { }
    }
}
