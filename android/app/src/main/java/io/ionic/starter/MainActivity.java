package io.ionic.starter;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

  @Override
  protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);

    Window window = getWindow();

    // força as barras do android a ficarem pretas
    window.setStatusBarColor(Color.BLACK);
    window.setNavigationBarColor(Color.BLACK);

    // evita barra de navegação clara
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      View decorView = window.getDecorView();

      int flags = decorView.getSystemUiVisibility();

      flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
      flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;

      decorView.setSystemUiVisibility(flags);
    }

    // evita comportamento de tela por baixo das barras em androids mais novos
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      window.setDecorFitsSystemWindows(true);
    }
  }
}