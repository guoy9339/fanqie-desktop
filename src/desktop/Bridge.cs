using System;
using System.IO;
using System.Text;
using System.Windows.Forms;
using System.Diagnostics;
using Microsoft.Win32;
using System.Web.Script.Serialization;
static class Bridge {
    const string source="chrome-extension://bohpkphbppiecpcemkijmdffhfbbpdha/";
    const string key=@"Software\Google\Chrome\NativeMessagingHosts\local.fanqie.desktop";
    static readonly string here=AppDomain.CurrentDomain.BaseDirectory;
    static readonly string exe=Path.GetFullPath(Path.Combine(here,@"..\番茄清单.exe"));
    static readonly string manifest=Path.Combine(here,"local.fanqie.desktop.json");
    [STAThread] static void Main(string[] args){
        if(args.Length==0){Setup();return;}
        if(args[0]!=source)return;
        try{
            using(var input=new BinaryReader(Console.OpenStandardInput()))
            using(var output=new BinaryWriter(Console.OpenStandardOutput())){
                int n=input.ReadInt32();if(n<2||n>128)return;
                var cmd=Encoding.UTF8.GetString(input.ReadBytes(n));
                if(cmd!="{\"open\":true}")return;
                // Never interpret a path, argument, or command from a message.
                if(File.Exists(exe)){
                    Process.Start(new ProcessStartInfo(exe){UseShellExecute=false,WorkingDirectory=Path.GetDirectoryName(exe)});
                    var response=Encoding.UTF8.GetBytes("{\"ok\":true}");
                    output.Write(response.Length);output.Write(response);output.Flush();
                }
            }
        }catch(IOException){}
    }
    static void Setup(){
        try{
            var answer=MessageBox.Show("让 Chrome 的「番茄清单 · 切回桌面版」扩展能唤醒这份桌面版？\n\n是：为当前用户登记启动程序。随后请在 Chrome 加载「扩展」文件夹。\n否：取消本软件的登记。请同时停用扩展以恢复网页版。\n取消：不做更改。","番茄清单 · 浏览器联动",MessageBoxButtons.YesNoCancel,MessageBoxIcon.Question);
            if(answer==DialogResult.Cancel)return;
            if(answer==DialogResult.No){
                using(var k=Registry.CurrentUser.OpenSubKey(key)){
                    if(k==null||!String.Equals((string)k.GetValue(""),manifest,StringComparison.OrdinalIgnoreCase)){MessageBox.Show("本目录没有登记。");return;}
                }
                Registry.CurrentUser.DeleteSubKey(key,false);
                MessageBox.Show("已取消本目录的登记。请在 Chrome 停用联动扩展。");return;
            }
            if(!File.Exists(exe)){MessageBox.Show("没有找到同一套文件里的番茄清单.exe，请先完整解压。");return;}
            var obj=new{name="local.fanqie.desktop",description="Fanqie desktop launcher",path=Application.ExecutablePath,type="stdio",allowed_origins=new[]{source}};
            File.WriteAllText(manifest,new JavaScriptSerializer().Serialize(obj),new UTF8Encoding(false));
            using(var k=Registry.CurrentUser.CreateSubKey(key))k.SetValue("",manifest);
            string path=Path.Combine(here,"扩展");
            MessageBox.Show("已登记。请在 Chrome 地址栏输入 chrome://extensions，开启「开发者模式」，点击「加载已解压的扩展程序」，选择以下文件夹：\n\n"+path+"\n\n首次使用前请先退出原版计时窗口。","番茄清单");
        }catch(Exception e){MessageBox.Show(e.Message,"番茄清单");}
    }
}
