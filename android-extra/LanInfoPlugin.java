package com.hasema.matamna;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.Collections;

/**
 * بيقرا عنوان الشبكة الحقيقي من طبقة أندرويد (مش من المتصفح).
 * بيدور على أول واجهة IPv4 غير loopback، وبيفضّل واي فاي / هوت سبوت.
 */
@CapacitorPlugin(name = "LanInfo")
public class LanInfoPlugin extends Plugin {

  @PluginMethod
  public void getIp(PluginCall call) {
    JSObject ret = new JSObject();
    String best = null;
    String bestName = "";
    try {
      for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
        if (ni == null || !ni.isUp() || ni.isLoopback()) continue;
        String name = ni.getName() == null ? "" : ni.getName();
        boolean preferred = name.startsWith("wlan") || name.startsWith("ap")
            || name.startsWith("swlan") || name.startsWith("eth") || name.startsWith("rndis");
        for (InetAddress addr : Collections.list(ni.getInetAddresses())) {
          if (!(addr instanceof Inet4Address) || addr.isLoopbackAddress()) continue;
          String ip = addr.getHostAddress();
          if (ip == null) continue;
          boolean priv = ip.startsWith("192.168.") || ip.startsWith("10.")
              || ip.startsWith("172.16.") || ip.startsWith("172.17.") || ip.startsWith("172.18.")
              || ip.startsWith("172.19.") || ip.startsWith("172.2") || ip.startsWith("172.30.")
              || ip.startsWith("172.31.");
          if (!priv) continue;
          if (best == null) { best = ip; bestName = name; }
          if (preferred) { best = ip; bestName = name; break; }
        }
        if (best != null && preferred) break;
      }
      ret.put("ok", best != null);
      ret.put("ip", best == null ? "" : best);
      ret.put("iface", bestName);
      /* جيت واي الشبكة: على الهوت سبوت هو عنوان المضيف نفسه */
      String gw = "";
      try {
        android.net.wifi.WifiManager wm =
            (android.net.wifi.WifiManager) getContext().getApplicationContext()
                .getSystemService(android.content.Context.WIFI_SERVICE);
        if (wm != null) {
          android.net.DhcpInfo di = wm.getDhcpInfo();
          if (di != null && di.gateway != 0) {
            int g = di.gateway;
            gw = (g & 0xFF) + "." + ((g >> 8) & 0xFF) + "." + ((g >> 16) & 0xFF) + "." + ((g >> 24) & 0xFF);
          }
        }
      } catch (Throwable t) { }
      ret.put("gateway", gw);
    } catch (Exception e) {
      ret.put("ok", false);
      ret.put("error", String.valueOf(e.getMessage()));
    }
    call.resolve(ret);
  }
}
