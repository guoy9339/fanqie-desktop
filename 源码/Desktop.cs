using System;
using System.IO;
using System.Text;
using System.Drawing;
using System.Windows.Forms;
using System.Threading;
using System.Diagnostics;
using System.Collections.Generic;
using System.Web.Script.Serialization;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Timer = System.Windows.Forms.Timer;

static class App {
#if TEST
    const string token=@"Local\Fanqie.QA.328";
    public static readonly string profile=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"test-profile");
#else
    const string token=@"Local\Fanqie.Desktop.2026";
    public static readonly string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"FanqieDesktop");
#endif
    public static string folder=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"应用");
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] static extern bool AllowSetForegroundWindow(int process);
    [STAThread] static void Main(){
        SetProcessDPIAware();
        bool first;
        using(var wake=new EventWaitHandle(false,EventResetMode.AutoReset,token+".show"))
        using(var mutex=new Mutex(true,token,out first)){
            if(!first){
                foreach(Process p in Process.GetProcessesByName(Process.GetCurrentProcess().ProcessName)){
                    try{if(p.Id!=Process.GetCurrentProcess().Id && p.MainModule.FileName==Application.ExecutablePath)AllowSetForegroundWindow(p.Id);}catch{}
                }
                wake.Set();return;
            }
            try{
                Directory.CreateDirectory(profile);
                Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
                CoreWebView2Environment.SetLoaderDllFolderPath(folder);
                Application.Run(new Desktop(wake));
            }catch(Exception e){Error(e);}
        }
    }
    public static void Error(Exception ex){
#if TEST
        File.AppendAllText(Path.Combine(profile,"error.txt"),ex.ToString());
        Environment.Exit(2);
#else
        MessageBox.Show("无法启动番茄清单。请保留应用文件夹并检查 Microsoft Edge WebView2 运行时。\n"+ex.Message,"番茄清单");
#endif
    }
}
class Preferences {
    public int x=int.MinValue,y=0,width=0,height=0,alpha=100;
    public bool fold=false,visible=true;
}
partial class Desktop:Form {
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
    readonly Timer motion=new Timer{Interval=15};
    Point pointer;Rectangle initial;bool resizing;
    void MoveTo(Point pos){
        int dx=pos.X-pointer.X,dy=pos.Y-pointer.Y;
        if(resizing){
            var a=Screen.FromRectangle(initial).WorkingArea;
            note.Size=new Size(Math.Max(px(280),Math.Min(initial.Width+dx,a.Right-initial.Left)),
                Math.Max(px(298),Math.Min(initial.Height+dy,a.Bottom-initial.Top)));
        }else note.Location=new Point(initial.X+dx,initial.Y+dy);
    }
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h,int attr,ref int value,int len);
    readonly JavaScriptSerializer json=new JavaScriptSerializer{MaxJsonLength=16*1024*1024};
    readonly string prefsPath=Path.Combine(App.profile,"note.json");
    readonly Timer clock=new Timer{Interval=500}, poll=new Timer{Interval=100}, saver=new Timer{Interval=350};
    readonly WebView2 home=new WebView2{Dock=DockStyle.Fill}, sticky=new WebView2{Dock=DockStyle.Fill};
    readonly Form note=new Form{ShowInTaskbar=false,FormBorderStyle=FormBorderStyle.None,TopMost=true,Text="番茄清单 · 便利贴",StartPosition=FormStartPosition.Manual,BackColor=Color.FromArgb(255,252,242)};
    Preferences pref=new Preferences();
    bool ready,valid,loading,changing,closing,homeReady,noteReady;
    string latest;
    double scale;
    const string origin="https://fanqie.example/";
    CoreWebView2Environment env;
    int px(int v){return (int)Math.Round(v*scale);}
    public Desktop(EventWaitHandle wake){
        Text="番茄清单";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        using(Graphics g=CreateGraphics())scale=g.DpiX/96.0;
        StartPosition=FormStartPosition.CenterScreen;var area=Screen.PrimaryScreen.WorkingArea;
        Size=new Size(Math.Min(px(1360),area.Width),Math.Min(px(890),area.Height));
        MinimumSize=new Size(px(500),px(420));
        Controls.Add(home);note.Controls.Add(sticky);note.Icon=Icon;
        try{pref=json.Deserialize<Preferences>(File.ReadAllText(prefsPath))??new Preferences();}catch{}
        pref.alpha=Math.Max(40,Math.Min(100,pref.alpha));
        if(pref.width<=0)pref.width=px(326);
        if(pref.height<=0)pref.height=px(408);
        if(pref.x==int.MinValue){pref.x=area.Right-pref.width-px(22);pref.y=area.Top+px(65);}
        LayoutNote();
        note.Opacity=pref.alpha/100.0;
        note.FormClosing+=(s,e)=>{if(!closing && e.CloseReason==CloseReason.UserClosing){e.Cancel=true;SetVisible(false);}};
        note.LocationChanged+=(s,e)=>Remember();
        note.SizeChanged+=(s,e)=>Remember();
        note.Shown+=(s,e)=>{try{int corner=2;DwmSetWindowAttribute(note.Handle,33,ref corner,4);}catch{}};
        saver.Tick+=(s,e)=>Save();
        motion.Tick+=(s,e)=>{
            if((Control.MouseButtons&MouseButtons.Left)==0){motion.Stop();LayoutNote();return;}
            MoveTo(Cursor.Position);
        };
        poll.Tick+=(s,e)=>{if(wake.WaitOne(0))BringHome();};poll.Start();
        clock.Tick+=(s,e)=>{if(homeReady && valid)Post(home,new {kind="pulse"});};
        Shown+=async(s,e)=>{try{
            env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(App.profile,"webview"));
            await Setup(home,"index.html");
        }catch(Exception ex){App.Error(ex);Close();}};
        FormClosing+=(s,e)=>{closing=true;motion.Stop();clock.Stop();poll.Stop();Save();note.Close();note.Dispose();};
    }
    static void External(Uri u){
        if(u!=null&&(u.Scheme=="https"||u.Scheme=="http"||u.Scheme=="mailto"))
            try{Process.Start(new ProcessStartInfo(u.AbsoluteUri){UseShellExecute=true});}catch{}
    }
    bool OpenQuestion(Uri u){
        if(u.Scheme!="https"||u.Host!="ysyx.oscc.cc"||!u.IsDefaultPort||u.UserInfo!=""||u.Query!=""||
           !System.Text.RegularExpressions.Regex.IsMatch(u.AbsolutePath,@"^/docs/2607/[fedcb]/[1-9]\.html$"))return false;
        var m=System.Text.RegularExpressions.Regex.Match(u.Fragment,@"^#fq([1-9][0-9]?)=([^:]{1,1300})(?::~:text=.+)?$");
        if(!m.Success)return false;
        string title=Uri.UnescapeDataString(m.Groups[2].Value);
        if(title.Length>200||title.IndexOfAny(new[]{'\r','\n','\0'})>=0)return false;
        ShowReading(u,int.Parse(m.Groups[1].Value),title);
        return true;
    }
    async void ShowReading(Uri link,int number,string title){
        string page=link.GetLeftPart(UriPartial.Path);
        string phrase=link.Fragment.Contains(":~:text=")?link.Fragment.Substring(link.Fragment.IndexOf(":~:text=")+8):Uri.EscapeDataString(title);
        Uri full=new Uri(page+"#:~:text="+phrase);
        var w=new Form{Text=title+"  ·  一生一芯",Icon=Icon,StartPosition=FormStartPosition.CenterScreen,MinimumSize=new Size(px(630),px(400)),BackColor=Color.White};
        var area=Screen.FromControl(this).WorkingArea;
        w.Size=new Size(Math.Min(area.Width,px(1140)),Math.Min(area.Height,px(850)));
        var bar=new Panel{Dock=DockStyle.Top,Height=px(50),BackColor=Color.FromArgb(249,248,245),Padding=new Padding(px(12),px(8),px(12),px(8))};
        var loc=new Button{Text="定位原题",Dock=DockStyle.Right,Width=px(96),FlatStyle=FlatStyle.Flat,Enabled=false};
        var open=new Button{Text="浏览器打开",Dock=DockStyle.Right,Width=px(112),FlatStyle=FlatStyle.Flat};
        var status=new Label{Text="正在加载官方讲义…",Dock=DockStyle.Fill,AutoEllipsis=true,TextAlign=ContentAlignment.MiddleLeft,ForeColor=Color.FromArgb(47,65,72)};
        foreach(var b in new[]{loc,open}){b.FlatAppearance.BorderSize=0;b.Cursor=Cursors.Hand;b.ForeColor=Color.FromArgb(40,96,126);}
        bar.Font=new Font("Microsoft YaHei UI",10);bar.Controls.Add(status);bar.Controls.Add(loc);bar.Controls.Add(open);
        var v=new WebView2{Dock=DockStyle.Fill,AllowExternalDrop=false};
        w.Controls.Add(v);w.Controls.Add(bar);w.Show(this);
        open.Click+=(s,e)=>External(full);
        try{
            await v.EnsureCoreWebView2Async(env);
            if(w.IsDisposed)return;
            var core=v.CoreWebView2;
            core.Settings.IsWebMessageEnabled=false;
            core.Settings.AreHostObjectsAllowed=false;
            core.PermissionRequested+=(s,e)=>{e.State=CoreWebView2PermissionState.Deny;};
            core.NewWindowRequested+=(s,e)=>{e.Handled=true;Uri target;if(e.IsUserInitiated&&Uri.TryCreate(e.Uri,UriKind.Absolute,out target))External(target);};
            core.NavigationStarting+=(s,e)=>{
                Uri target;
                if(!Uri.TryCreate(e.Uri,UriKind.Absolute,out target)){e.Cancel=true;return;}
                if(target.GetLeftPart(UriPartial.Path)!=page){e.Cancel=true;if(e.IsUserInitiated)External(target);}
            };
            string script=@"(function(n,title){
               if(location.origin!=='https://ysyx.oscc.cc')return 'wrong';
               const normalize=s=>s.trim().replace(/\s+/g,' ');
               const all=Array.from(document.querySelectorAll('.theme-default-content .custom-container.c-yellow'));
               const name=b=>normalize(b?.querySelector('.custom-container-title h4')?.textContent||'');
               const matches=all.filter(b=>name(b)===title);
               const box=name(all[n-1])===title?all[n-1]:matches.length===1?matches[0]:null;
               if(!box)return 'missing';
               if(window.__fqStop)window.__fqStop();
               const events=['wheel','pointerdown','touchstart','keydown'];
               let timer, start=performance.now();
               const stop=()=>{clearInterval(timer);events.forEach(e=>removeEventListener(e,stop,true));};
               window.__fqStop=stop;
               events.forEach(e=>addEventListener(e,stop,{capture:true,passive:true}));
               box.style.outline='3px solid #e99e23';box.style.outlineOffset='3px';
               const move=()=>{
                 if(performance.now()-start>10000){stop();return;}
                 if(!box.isConnected){stop();return;}
                 const y=box.getBoundingClientRect().top;
                 if(Math.abs(y-105)>3)scrollBy({top:y-105,behavior:'instant'});
               };
               move();timer=setInterval(move,200);
               return 'found';
            })("+number+","+json.Serialize(title)+")";
            Func<Task> locate=async ()=>{
                try{
                    if(w.IsDisposed||core.Source.Split('#')[0]!=page)return;
                    var found=await core.ExecuteScriptAsync(script);
                    if(w.IsDisposed)return;
                    status.Text=found=="\"found\""?"已定位  ·  "+title:"未匹配到原题，请核对讲义版本或重试";
                }catch{if(!w.IsDisposed)status.Text="请重试定位或在浏览器中打开";}
            };
            loc.Click+=async(s,e)=>{if(loc.Text=="重新加载")core.Navigate(page);else await locate();};
            core.DOMContentLoaded+=async(s,e)=>{if(!w.IsDisposed){loc.Enabled=true;loc.Text="定位原题";await locate();}};
            core.NavigationCompleted+=async(s,e)=>{
                if(w.IsDisposed||e.WebErrorStatus==CoreWebView2WebErrorStatus.OperationCanceled)return;
                loc.Enabled=true;
                if(!e.IsSuccess){status.Text="讲义加载失败，请检查网络";loc.Text="重新加载";return;}
                loc.Text="定位原题";
                if(!status.Text.StartsWith("已定位"))await locate();
            };
            core.Navigate(page);
        }catch{if(!w.IsDisposed)status.Text="未能加载讲义，可在浏览器中打开";}
    }

    void BringHome(){
        if(WindowState==FormWindowState.Minimized)WindowState=FormWindowState.Normal;
        Show();Activate();BringToFront();SetForegroundWindow(Handle);
    }
    async Task Setup(WebView2 view,string file){
        await view.EnsureCoreWebView2Async(env);
        var c=view.CoreWebView2;
        c.SetVirtualHostNameToFolderMapping("fanqie.example",Path.Combine(App.folder,"web"),CoreWebView2HostResourceAccessKind.Deny);
        c.Settings.IsStatusBarEnabled=false;c.Settings.IsZoomControlEnabled=view==home;
        c.Settings.AreDefaultContextMenusEnabled=view==home;
        c.Settings.IsSwipeNavigationEnabled=false;
        view.AllowExternalDrop=false;
        string target=origin+file;
        c.NavigationStarting+=(s,a)=>{
            if(a.Uri.Split('#')[0]!=target){a.Cancel=true;return;}
            if(view==home){homeReady=false;valid=false;ready=false;note.Hide();}else noteReady=false;
        };
        c.NewWindowRequested+=(s,a)=>{
            a.Handled=true;Uri uri;
            if(a.IsUserInitiated && Uri.TryCreate(a.Uri,UriKind.Absolute,out uri) && (uri.Scheme=="http"||uri.Scheme=="https"||uri.Scheme=="mailto"))
                {if(!OpenQuestion(uri))External(uri);}
        };
        c.WebMessageReceived+=(s,a)=>{
            if(a.Source.Split('#')[0]!=target||closing)return;
            string raw=a.WebMessageAsJson;
            var m=json.Deserialize<Dictionary<string,object>>(raw);
            if(m==null||!m.ContainsKey("kind"))return;
            string kind=m["kind"] as string;
            if(view==home){
                if(kind=="state"){
                    homeReady=true;valid=(bool)m["valid"];latest=raw;
                    clock.Enabled=valid&&(bool)m["running"];
                    if(!valid){note.Hide();ready=false;return;}
                    if(!ready){ready=true;SetVisible(pref.visible);}
                    if(noteReady && note.Visible)sticky.CoreWebView2.PostWebMessageAsJson(raw);
                }else if(kind=="pin" && valid)SetVisible(!pref.visible);
            }else{
                if(kind=="ready"){noteReady=true;UpdatePrefs();if(latest!=null)c.PostWebMessageAsJson(latest);return;}
                if(!valid)return;
                switch(kind){
                    case "action":home.CoreWebView2.PostWebMessageAsJson(raw);break;
                    case "main":BringHome();break;
                    case "close":SetVisible(false);break;
                    case "fold":pref.fold=!pref.fold;LayoutNote();UpdatePrefs();Later();break;
                    case "alpha":pref.alpha=Math.Max(40,Math.Min(100,Convert.ToInt32(m["value"])));note.Opacity=pref.alpha/100.0;Later();break;
                    case "drag":case "resize":
                        if((Control.MouseButtons&MouseButtons.Left)==0)break;
                        pointer=Cursor.Position;initial=note.Bounds;resizing=kind=="resize"&&!pref.fold;
                        motion.Start();break;
                }
            }
        };
        c.Navigate(target);
    }
    void Post(WebView2 w,object o){if(!closing && w.CoreWebView2!=null)w.CoreWebView2.PostWebMessageAsJson(json.Serialize(o));}
    void UpdatePrefs(){if(noteReady)Post(sticky,new{kind="prefs",fold=pref.fold,alpha=pref.alpha});}
    async void SetVisible(bool open){
        pref.visible=open;Later();
        if(homeReady)Post(home,new{kind="shown",value=open});
        if(!open||!valid){note.Hide();return;}
        LayoutNote();note.Show();note.TopMost=true;
        if(!loading && sticky.CoreWebView2==null){
            loading=true;
            try{await Setup(sticky,"note.html");}
            catch(Exception e){if(!closing){SetVisible(false);App.Error(e);}}
            finally{loading=false;}
        }else if(noteReady){UpdatePrefs();if(latest!=null)sticky.CoreWebView2.PostWebMessageAsJson(latest);}
    }
    void LayoutNote(){
        changing=true;
        var a=Screen.FromRectangle(new Rectangle(pref.x,pref.y,pref.width,pref.height)).WorkingArea;
        int w=Math.Min(a.Width,Math.Max(px(280),pref.width)),h=pref.fold?px(143):Math.Min(a.Height,Math.Max(px(298),pref.height));
        note.MinimumSize=new Size(px(280),pref.fold?px(143):px(298));
        note.Bounds=new Rectangle(Math.Max(a.Left,Math.Min(a.Right-w,pref.x)),Math.Max(a.Top,Math.Min(a.Bottom-h,pref.y)),w,h);
        changing=false;Remember();
    }
    void Remember(){
        if(changing||closing||note.WindowState!=FormWindowState.Normal)return;
        pref.x=note.Left;pref.y=note.Top;pref.width=note.Width;
        if(!pref.fold)pref.height=note.Height;
        Later();
    }
    void Later(){saver.Stop();saver.Start();}
    void Save(){
        saver.Stop();
        try{File.WriteAllText(prefsPath,json.Serialize(pref),Encoding.UTF8);}catch(IOException){}
    }
}
