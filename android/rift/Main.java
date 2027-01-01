package com.hijjawix.rift;
import android.app.Activity;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import java.io.*;

public final class Main extends Activity {
    private static final String SITE="https://hijjawix.com", GAME=SITE+"/rift/";
    private static final String MIC=android.Manifest.permission.RECORD_AUDIO;
    private WebView web;
    private PermissionRequest pending;
    private boolean visible;

    private static String room(Uri uri) {
        if(uri==null || !uri.isHierarchical()) return null;
        String code=uri.getQueryParameter("room");
        return code!=null && code.matches("[A-Z2-9]{8}") ? code : null;
    }
    private void open(Intent intent,boolean first) {
        Uri uri=intent.getData();
        String code=uri!=null && uri.toString().startsWith(GAME+"?") ? room(uri) : null;
        if(code!=null) web.loadUrl(GAME+"?room="+code);
        else if(uri!=null && (GAME+"?guide=1").equals(uri.toString())) web.loadUrl(GAME+"?guide=1");
        else if(first) web.loadUrl(GAME);
    }
    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        open(intent,false);
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web=new WebView(this);
        web.setBackgroundColor(0xff060a14);
        android.widget.FrameLayout frame=new android.widget.FrameLayout(this);
        frame.addView(web);
        frame.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener(){
          public WindowInsets onApplyWindowInsets(View v, WindowInsets i){
            v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),
                         i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());
            return i;}
        });
        setContentView(frame);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){
                Uri uri=r.getUrl();
                if(r.isForMainFrame() && "rift".equals(uri.getScheme()) && "share".equals(uri.getHost()) && room(uri)!=null){
                    Intent send=new Intent(Intent.ACTION_SEND).setType("text/plain")
                        .putExtra(Intent.EXTRA_TEXT,"تحدّاني في RIFT\n"+GAME+"?room="+room(uri));
                    startActivity(Intent.createChooser(send,"RIFT"));
                }
                return true;
            }
            // Serve only the packaged game. WebSockets retain the website's HTTPS origin.
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
                Uri u=r.getUrl();
                if("https".equals(u.getScheme()) && "hijjawix.com".equals(u.getEncodedAuthority())){
                    String file=u.getPath();
                    if("/rift/guide.mp4".equals(file))try{
                        return new WebResourceResponse("video/mp4",null,getAssets().open("guide.mp4"));
                    }catch(IOException ignored){}
                    if("/rift/".equals(file))file="index.html";
                    else if(file.matches("/rift/(qr|squad|g1|voice|jsqr|scan)[.]js"))file=file.substring(6);
                    else file=null;
                    if(file!=null)try{
                        return new WebResourceResponse(file.endsWith(".js")?"application/javascript":"text/html",
                            "UTF-8",getAssets().open(file));
                    }catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",null,null);
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public void onPermissionRequest(PermissionRequest req){
                String[] resources=req.getResources();
                if(!visible || pending!=null || !SITE.equals(req.getOrigin().toString().replaceFirst("/$",""))
                  || resources.length!=1){
                    req.deny();return;
                }
                String permission;
                if(PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resources[0]))permission=android.Manifest.permission.CAMERA;
                else if(PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resources[0]))permission=MIC;
                else {req.deny();return;}
                if(checkSelfPermission(permission)==PackageManager.PERMISSION_GRANTED)req.grant(resources);
                else {pending=req;requestPermissions(new String[]{permission},40);}
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest req){
                if(req==pending)pending=null;
            }
        });
        open(getIntent(),true);
    }
    @Override public void onRequestPermissionsResult(int id,String[] permissions,int[] results){
        super.onRequestPermissionsResult(id,permissions,results);
        if(id==40 && pending!=null){
            PermissionRequest req=pending;pending=null;
            if(visible && results.length==1 && results[0]==PackageManager.PERMISSION_GRANTED)
                req.grant(req.getResources());
            else req.deny();
        }
    }
    @Override protected void onStart(){super.onStart();visible=true;web.onResume();}
    @Override protected void onStop(){
        visible=false;
        if(pending!=null){pending.deny();pending=null;}
        web.evaluateJavascript("if(typeof stopVoice==='function')stopVoice();if(typeof stopScan==='function')stopScan()",null);
        web.onPause();super.onStop();
    }
    @Override protected void onDestroy(){
        ((ViewGroup)web.getParent()).removeView(web);
        web.destroy();super.onDestroy();
    }
}
