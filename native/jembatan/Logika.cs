// Asisten FM27 — Jembatan · LOGIKA (dimuat ulang otomatis oleh inti tanpa menutup FM)
// • Perekam: setiap event tampilan → mesin dicatat lengkap (referensi + data bersarang) ke event.log.
// • Cetakan: event terakhir per jenis disimpan (referensi + salinan data) supaya bisa diputar ulang.
// • Pelaksana: membaca perintah.txt (ditulis Asisten), menjalankan, menulis hasil ke hasil.txt.
//   Format baris:  ping
//                  dump <eventID>
//                  kirim <eventID> ke=<kode:nilai,...> ref=<kode:nilai,...>  (tanpa cetakan; G = kode sesi)
//                  replay <eventID> [pers=<id internal>] [set=<kunci>[/<kunci>]:<s|b|i|n|d>:<nilai>;...]
//   s = teks, b = true/false, i = bilangan bulat, n = DynamicNumber, d = GameDate (yyyy-mm-dd). pers = 0x01000000 + dbi pemain (lihat Asisten).
using System;
using System.Collections.Generic;
using System.IO;
using System.Text;
using FM.GamePlugin;
using SI.Interop;
using SI.Core;
using HarmonyLib;

public static class Logika
{
    public static string Versi = "1.9";
    const uint PERS = 1348825715; // kode tipe "Pers" di referensi
    const uint GUID = 1198877028; // kode sesi game (berubah tiap save dimuat)
    static int lastGuid = -1;
    static string Dir { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "AsistenFM27", "jembatan"); } }
    class Tpl { public string Ident; public TypedValue Data; public string Name; public int Guid; }
    static readonly Dictionary<uint, Tpl> tpl = new Dictionary<uint, Tpl>();
    static int count;
    static bool replaying;

    // ---------------- Perekam ----------------
    public static void OnEvent(uint id, InteropReference r, TypedValue d)
    {
        try
        {
            string name; try { name = ((InteropEventIDs)id).ToString(); } catch { name = id.ToString(); }
            string ident = Ident(r);
            int g; if (r != null && r.TryGetValue(GUID, out g) && g != lastGuid) { lastGuid = g; try { File.WriteAllText(Path.Combine(Dir, "sesi.txt"), Environment.ProcessId + " " + g); } catch { } }
            TypedValue copy = null; try { copy = d == null ? null : TypedValue.CreateCopyFrom(d); } catch { }
            if (!replaying) tpl[id] = new Tpl { Ident = ident, Data = copy, Name = name, Guid = lastGuid };
            if (count++ > 30000) return;
            var sb = new StringBuilder();
            sb.Append(System.DateTime.Now.ToString("HH:mm:ss.fff")).Append('\t').Append(id).Append('\t').Append(name).Append(replaying ? "\t[ASISTEN]" : "").Append("\tke=").Append(ident).Append("\tdata=");
            Dump(d, 0, sb);
            sb.Append('\n');
            File.AppendAllText(Path.Combine(Dir, "event.log"), sb.ToString());
        }
        catch { }
    }

    static string Ident(InteropReference r)
    {
        if (r == null) return "null";
        try { return r.GetPersistentIdentity(); } catch { return "?"; }
    }

    static void Dump(TypedValue v, int depth, StringBuilder sb)
    {
        if (v == null) { sb.Append("null"); return; }
        string t = "?"; try { var dt = v.DataType; t = dt != null ? dt.Name : "?"; } catch { }
        Il2CppSystem.Object o = null; try { o = v.Get(); } catch { }
        try
        {
            var ir = o == null ? null : o.TryCast<InteropReference>();
            if (ir != null) { sb.Append("ref(").Append(Ident(ir)).Append(')'); return; }
            var rec = o == null ? null : o.TryCast<Record>();
            if (rec != null)
            {
                sb.Append(t).Append('{');
                if (depth > 4) { sb.Append("…}"); return; }
                var e = rec.Keys.GetEnumerator(); int n = 0;
                while (e.MoveNext() && n++ < 300)
                {
                    uint k = e.Current; sb.Append(k).Append('=');
                    try { Dump(rec[k], depth + 1, sb); } catch { sb.Append('?'); }
                    sb.Append("; ");
                }
                sb.Append('}'); return;
            }
            var list = o == null ? null : o.TryCast<Il2CppSystem.Collections.Generic.List<TypedValue>>();
            if (list != null)
            {
                sb.Append("list[");
                for (int i = 0; i < list.Count && i < 100; i++) { if (i > 0) sb.Append(", "); try { Dump(list[i], depth + 1, sb); } catch { sb.Append('?'); } }
                sb.Append(']'); return;
            }
        }
        catch { }
        string s = "?"; try { s = v.AsString(); } catch { }
        sb.Append(t).Append(':').Append(s);
    }

    // ---------------- Pelaksana perintah ----------------
    // ---------------- Kunci editor FM (Mode Karier Legit/Hybrid) ----------------
    // Asisten menulis kunci-editor.txt ("1" = kunci). Patch Harmony kedua pada SendEvent (prefix bool) menolak
    // event konfirmasi In-Game Editor (pensil) dan Paksa Hasil Laga. Dipasang ulang setiap logika dimuat ulang.
    static Harmony hk;
    static bool kunci;
    static int kunciCek;
    static readonly Dictionary<uint, bool> blokirId = new Dictionary<uint, bool>();
    static readonly string[] BLOKIR = { "EventFmxConfirmEditorChange", "EventFmxEditForcedResult" };
    static void PasangKunci()
    {
        if (hk != null) return;
        hk = new Harmony("asisten.fm27.kunci");
        try { Harmony.UnpatchID("asisten.fm27.kunci"); } catch { }
        var target = AccessTools.Method(typeof(GameInteropSubsystem), "SendEvent");
        hk.Patch(target, new HarmonyMethod(typeof(Logika).GetMethod("SaringEvent")));
        // Pensil editor: klik pensil → IGEModule.OnOpenIGEPanelEvent → OpenIGEPanel(...). Saat terkunci keduanya dilewati,
        // jadi panel In-Game Editor tidak pernah terbuka (terbukti lewat rekam 30 Nov).
        var ige = AccessTools.TypeByName("FM.UI.IGEModule");
        if (ige == null) throw new Exception("FM.UI.IGEModule tidak ditemukan");
        var tolak = new HarmonyMethod(typeof(Logika).GetMethod("SaringIGE"));
        foreach (var nm in new[] { "OnOpenIGEPanelEvent", "OpenIGEPanel", "OnEditAction" })
            foreach (var m in ige.GetMethods(System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.DeclaredOnly))
                if (m.Name == nm) hk.Patch(m, tolak);
    }
    static System.DateTime igeLast;
    public static bool SaringIGE(System.Reflection.MethodBase __originalMethod)
    {
        if (!kunci) return true;
        if ((System.DateTime.Now - igeLast).TotalSeconds > 3)
        {
            igeLast = System.DateTime.Now;
            try { File.AppendAllText(Path.Combine(Dir, "blokir.log"), System.DateTime.Now.ToString("s") + " IGE " + __originalMethod.Name + Environment.NewLine); } catch { }
        }
        return false;
    }
    public static bool SaringEvent(uint eventID)
    {
        if (!kunci) return true;
        bool b;
        if (!blokirId.TryGetValue(eventID, out b))
        {
            string n; try { n = ((InteropEventIDs)eventID).ToString(); } catch { n = ""; }
            b = Array.IndexOf(BLOKIR, n) >= 0; blokirId[eventID] = b;
        }
        if (!b) return true;
        try { File.AppendAllText(Path.Combine(Dir, "blokir.log"), System.DateTime.Now.ToString("s") + " " + eventID + Environment.NewLine); } catch { }
        return false;
    }
    static void KunciTick()
    {
        try { PasangKunci(); } catch (Exception e) { try { File.AppendAllText(Path.Combine(Dir, "error.log"), System.DateTime.Now.ToString("s") + " kunci: " + e + Environment.NewLine); } catch { } hk = new Harmony("asisten.fm27.kunci-gagal"); }
        if (kunciCek++ % 4 != 0) return; // ±2 dtk
        try { string f = Path.Combine(Dir, "kunci-editor.txt"); kunci = File.Exists(f) && File.ReadAllText(f).Trim().StartsWith("1"); } catch { }
    }

    // ---------------- Pelacak (diagnostik, hanya membaca) ----------------
    // metode <regex>            → daftar Tipe::Metode(param) di rakitan FM.*/SI.* ke metode.txt
    // rekam <Tipe.Lengkap>::<Metode> → catat setiap panggilan (argumen) ke rekam.log; rekam-stop untuk melepas
    static string Metode(string pola)
    {
        var re = new System.Text.RegularExpressions.Regex(pola, System.Text.RegularExpressions.RegexOptions.IgnoreCase);
        var sb = new StringBuilder(); int n = 0;
        foreach (var asm in AppDomain.CurrentDomain.GetAssemblies())
        {
            string an = asm.GetName().Name; if (!(an.StartsWith("FM.") || an.StartsWith("SI.") || an.StartsWith("Assembly-CSharp"))) continue;
            Type[] ts; try { ts = asm.GetTypes(); } catch (System.Reflection.ReflectionTypeLoadException e) { ts = e.Types; }
            foreach (var t in ts)
            {
                if (t == null) continue;
                System.Reflection.MethodInfo[] ms; try { ms = t.GetMethods(System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.DeclaredOnly); } catch { continue; }
                foreach (var m in ms)
                {
                    if (!re.IsMatch(t.FullName + "::" + m.Name)) continue;
                    var ps = new List<string>(); foreach (var p in m.GetParameters()) ps.Add(p.ParameterType.Name + " " + p.Name);
                    sb.Append(an).Append(" | ").Append(t.FullName).Append("::").Append(m.Name).Append('(').Append(string.Join(", ", ps.ToArray())).Append(")\n");
                    if (++n > 3000) break;
                }
            }
        }
        File.WriteAllText(Path.Combine(Dir, "metode.txt"), sb.ToString());
        return "metode: " + n + " cocok → metode.txt";
    }
    static string Rekam(string target)
    {
        int i = target.IndexOf("::"); string tn = target.Substring(0, i), mn = target.Substring(i + 2);
        Type t = null; foreach (var asm in AppDomain.CurrentDomain.GetAssemblies()) { t = asm.GetType(tn); if (t != null) break; }
        if (t == null) throw new Exception("tipe tidak ditemukan: " + tn);
        var h = new Harmony("asisten.fm27.rekam"); int n = 0;
        var pre = new HarmonyMethod(typeof(Logika).GetMethod("CatatPanggilan"));
        foreach (var m in t.GetMethods(System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.DeclaredOnly))
            if (m.Name == mn && !m.IsAbstract) { h.Patch(m, pre); n++; }
        return "rekam " + target + ": " + n + " overload dipasang";
    }
    static int rekamN;
    public static void CatatPanggilan(System.Reflection.MethodBase __originalMethod, object[] __args)
    {
        try
        {
            if (rekamN++ > 5000) return;
            var sb = new StringBuilder(System.DateTime.Now.ToString("HH:mm:ss.fff")).Append('\t').Append(__originalMethod.DeclaringType.Name).Append("::").Append(__originalMethod.Name);
            if (__args != null) foreach (var a in __args)
                {
                    sb.Append("\t");
                    var tv = a as TypedValue; if (tv != null) { Dump(tv, 0, sb); continue; }
                    string s; try { s = a == null ? "null" : a.ToString(); } catch { s = "?"; }
                    sb.Append(s.Length > 300 ? s.Substring(0, 300) : s);
                }
            File.AppendAllText(Path.Combine(Dir, "rekam.log"), sb.Append('\n').ToString());
        }
        catch { }
    }

    public static void Tick(GameInteropSubsystem sub)
    {
        KunciTick();
        string f = Path.Combine(Dir, "perintah.txt");
        if (!File.Exists(f)) return;
        string[] lines; try { lines = File.ReadAllLines(f); File.Delete(f); } catch { return; }
        var res = new StringBuilder();
        foreach (var raw in lines)
        {
            var line = raw.Trim(); if (line.Length == 0 || line.StartsWith("#")) continue;
            try { var hasil = Jalankan(sub, line); res.Append("OK ").Append(hasil).Append('\n'); }
            catch (Exception e) { res.Append("GAGAL ").Append(line).Append(" :: ").Append(e.GetType().Name).Append(": ").Append(e.Message).Append('\n'); }
        }
        File.AppendAllText(Path.Combine(Dir, "hasil.txt"), System.DateTime.Now.ToString("s") + "\n" + res.ToString());
    }

    static string Jalankan(GameInteropSubsystem sub, string line)
    {
        var parts = line.Split(new[] { ' ' }, 3);
        string op = parts[0];
        if (op == "ping") return "ping versi " + Versi + " · cetakan: " + tpl.Count + " · sesi " + lastGuid + " · kunci-editor " + (kunci ? "ON" : "off") + (hk != null && hk.Id == "asisten.fm27.kunci" ? " (terpasang: SendEvent + IGE)" : " (gagal, lihat error.log)");
        if (op == "metode") return Metode(parts.Length > 1 ? line.Substring(7).Trim() : ".");
        if (op == "rekam") return Rekam(line.Substring(6).Trim());
        if (op == "rekam-stop") { try { Harmony.UnpatchID("asisten.fm27.rekam"); } catch { } return "rekam berhenti"; }
        uint id = uint.Parse(parts[1]);
        if (op == "kirim") return Kirim(sub, id, parts.Length > 2 ? parts[2] : "");
        if (op == "punya") { Tpl q; return "punya " + id + " " + (!tpl.TryGetValue(id, out q) ? "tidak" : q.Guid == lastGuid ? "ya" : "lain"); } // cek cetakan tanpa melempar galat
        Tpl t; if (!tpl.TryGetValue(id, out t)) throw new Exception("belum ada cetakan untuk event " + id + " — lakukan sekali secara manual di FM");
        if (t.Guid != lastGuid) throw new Exception("cetakan dari save/sesi lain — belum ada cetakan untuk event " + id + " di save ini; lakukan sekali secara manual di FM");
        if (op == "dump") { var sb = new StringBuilder(); Dump(t.Data, 0, sb); return t.Name + " ke=" + t.Ident + " data=" + sb; }
        if (op != "replay") throw new Exception("perintah tidak dikenal: " + op);
        int pers = -1; string sets = "";
        if (parts.Length > 2)
            foreach (var kv in parts[2].Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries))
            {
                if (kv.StartsWith("pers=")) pers = int.Parse(kv.Substring(5));
                else if (kv.StartsWith("set=")) sets = kv.Substring(4);
            }
        // set= boleh berisi spasi di nilai teks: ambil sisa baris setelah "set="
        int si = line.IndexOf(" set="); if (si >= 0) sets = line.Substring(si + 5);
        var r = BuatRef(t.Ident, pers);
        var data = t.Data;
        if (data != null)
        {
            Il2CppSystem.Object o = data.Get();
            var rec = o == null ? null : o.TryCast<Record>();
            if (rec != null)
            {
                if (pers >= 0) GantiPers(rec, pers, 0);
                var setPaths = new HashSet<string>(); var before = new Dictionary<string, string>(); Rata(rec, "", before, 0);
                foreach (var s in sets.Split(new[] { ';' }, StringSplitOptions.RemoveEmptyEntries)) { Atur(rec, s); setPaths.Add(s.Substring(0, s.IndexOf(':'))); }
                if (sets.Length > 0)
                {
                    var after = new Dictionary<string, string>(); Rata(rec, "", after, 0);
                    foreach (var kv in before) { if (setPaths.Contains(kv.Key)) continue; string v; if (!after.TryGetValue(kv.Key, out v) || v != kv.Value) { tpl.Remove(id); throw new Exception("pengaman: nilai " + kv.Key + " ikut berubah (" + kv.Value + " -> " + v + "), dibatalkan tanpa mengirim ke FM. Lakukan sekali lagi secara manual di FM."); } }
                }
            }
        }
        replaying = true;
        try { sub.SendEvent(id, r, data); } finally { replaying = false; }
        return "replay " + t.Name + " pers=" + pers + " set=" + sets;
    }

    static string Kirim(GameInteropSubsystem sub, uint id, string arg)
    {
        if (id != 859393332u) throw new Exception("event " + id + " tidak diizinkan"); // hanya AddDofTarget
        if (lastGuid < 0)
        {
            try { var p = File.ReadAllText(Path.Combine(Dir, "sesi.txt")).Split(' '); if (int.Parse(p[0]) == Environment.ProcessId) lastGuid = int.Parse(p[1]); } catch { }
        }
        if (lastGuid < 0) throw new Exception("sesi save belum dikenal - klik apa saja di FM (mis. buka pesan), lalu coba lagi");
        string ke = null, rf = null;
        foreach (var kv in arg.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries)) { if (kv.StartsWith("ke=")) ke = kv.Substring(3); else if (kv.StartsWith("ref=")) rf = kv.Substring(4); }
        if (ke == null || rf == null) throw new Exception("ke/ref kosong");
        var r = BuatRef(ke.Replace(":G", ":" + lastGuid), -1);
        var v = BuatRef(rf.Replace(":G", ":" + lastGuid), -1);
        TypedValue data = TypedValue.Create<InteropReference>(v);
        replaying = true;
        try { sub.SendEvent(id, r, data); } finally { replaying = false; }
        return "kirim " + id;
    }

    static void Rata(Record rec, string pre, Dictionary<string, string> outp, int depth)
    {
        if (depth > 5) return;
        var e = rec.Keys.GetEnumerator();
        while (e.MoveNext())
        {
            uint k = e.Current; string path = pre.Length == 0 ? k.ToString() : pre + "/" + k; TypedValue v = rec[k];
            Il2CppSystem.Object o = null; try { o = v == null ? null : v.Get(); } catch { }
            var sub = o == null ? null : o.TryCast<Record>();
            if (sub != null) { Rata(sub, path, outp, depth + 1); continue; }
            string str = "null"; try { str = v == null ? "null" : v.AsString(); } catch { str = "?"; }
            outp[path] = str;
        }
    }

    static InteropReference BuatRef(string ident, int pers)
    {
        var r = new InteropReference();
        foreach (var p in ident.Split(','))
        {
            var kv = p.Split(':'); if (kv.Length != 2) continue;
            uint k = uint.Parse(kv[0]); int v = int.Parse(kv[1]);
            r.SetValue(k, k == PERS && pers >= 0 ? pers : v);
        }
        return r;
    }

    static void GantiPers(Record rec, int pers, int depth)
    {
        if (depth > 5) return;
        var keys = new List<uint>(); var e = rec.Keys.GetEnumerator(); while (e.MoveNext()) keys.Add(e.Current);
        foreach (var k in keys)
        {
            TypedValue v = rec[k]; if (v == null) continue;
            Il2CppSystem.Object o = null; try { o = v.Get(); } catch { }
            if (o == null) continue;
            var ir = o.TryCast<InteropReference>();
            if (ir != null) { int old; if (ir.TryGetValue(PERS, out old)) v.SetValue(BuatRef(ir.GetPersistentIdentity(), pers)); continue; }
            var sub = o.TryCast<Record>();
            if (sub != null) GantiPers(sub, pers, depth + 1);
        }
    }

    static void Atur(Record rec, string spec)
    {
        // <kunci>[/<kunci>]:<tipe>:<nilai>
        int a = spec.IndexOf(':'), b = spec.IndexOf(':', a + 1);
        string path = spec.Substring(0, a), typ = spec.Substring(a + 1, b - a - 1), val = spec.Substring(b + 1);
        var keys = path.Split('/');
        Record cur = rec;
        for (int i = 0; i < keys.Length - 1; i++) cur = cur[uint.Parse(keys[i])].Get().TryCast<Record>();
        uint key = uint.Parse(keys[keys.Length - 1]);
        if (typ == "s") cur[key] = TypedValue.Create(val);
        else if (typ == "b") cur[key] = TypedValue.Create(val == "true" || val == "1");
        else if (typ == "i") cur[key] = TypedValue.Create(int.Parse(val));
        // n/d: salinan TypedValue baru — di FM beberapa kunci bisa memakai SATU objek nilai yang sama (mis. semua angka 0),
        // mengubahnya langsung ikut mengubah kunci lain (penyebab crash 27 Nov)
        else if (typ == "n") { var dn = new DynamicNumber(); dn.Set(int.Parse(val)); var tv = TypedValue.CreateCopyFrom(cur[key]); tv.SetValue(dn.BoxIl2CppObject()); cur[key] = tv; }
        else if (typ == "d") { var p = val.Split('-'); var gd = new GameDate(new Il2CppSystem.DateTime(int.Parse(p[0]), int.Parse(p[1]), int.Parse(p[2]))); var tv = TypedValue.CreateCopyFrom(cur[key]); tv.SetValue(gd.BoxIl2CppObject()); cur[key] = tv; }
        else throw new Exception("tipe tidak dikenal " + typ);
    }
}
