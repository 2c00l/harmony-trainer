package com.studymusictheory.pitchline;

import static org.junit.Assert.*;
import android.app.Instrumentation;
import android.content.Context;
import android.os.ParcelFileDescriptor;
import android.os.SystemClock;
import android.util.Base64;
import android.webkit.WebView;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;
import org.json.JSONObject;
import org.json.JSONTokener;
import org.junit.Test;
import org.junit.runner.RunWith;

/** Compare the rendered audio with Android's hardware timestamps on the same physical phone. */
@RunWith(AndroidJUnit4.class)
public class RenderedAudioTest {
    private final Instrumentation instrumentation = InstrumentationRegistry.getInstrumentation();
    private WebView web;

    private String evaluate(String script) throws Exception {
        ArrayBlockingQueue<String> result = new ArrayBlockingQueue<>(1);
        instrumentation.runOnMainSync(() -> web.evaluateJavascript(script, result::offer));
        String reply = result.poll(10, TimeUnit.SECONDS);
        assertNotNull("WebView did not reply", reply);
        return reply;
    }

    private JSONObject run(String expression) throws Exception {
        evaluate("window.__probeReply = null; Promise.resolve().then(() => (" + expression
            + ")).then(value => window.__probeReply = {value}, e => window.__probeReply = {error: String(e)}); void 0");
        long deadline = SystemClock.elapsedRealtime() + 55000;
        while (SystemClock.elapsedRealtime() < deadline) {
            String result = evaluate("JSON.stringify(window.__probeReply)");
            if (!result.equals("null") && !result.equals("\"null\"")) {
                JSONObject reply = new JSONObject((String) new JSONTokener(result).nextValue());
                assertFalse(reply.optString("error"), reply.has("error"));
                return reply;
            }
            SystemClock.sleep(80);
        }
        throw new AssertionError("Audio test timed out");
    }

    private String shell(String command) throws Exception {
        try (ParcelFileDescriptor fd = instrumentation.getUiAutomation().executeShellCommand(command);
             BufferedReader in = new BufferedReader(new InputStreamReader(new ParcelFileDescriptor.AutoCloseInputStream(fd)))) {
            return in.lines().collect(Collectors.joining("\n"));
        }
    }

    private void write(File folder, String name, String value) throws IOException {
        try (FileOutputStream file = new FileOutputStream(new File(folder, name))) {
            file.write(value.getBytes(StandardCharsets.UTF_8));
        }
    }

    @Test public void comparePlaybackWithAndWithoutMic() throws Exception {
        Context appContext = instrumentation.getTargetContext();
        File folder = appContext.getExternalMediaDirs()[0];
        assertNotNull(folder);
        shell("pm grant " + appContext.getPackageName() + " android.permission.RECORD_AUDIO");
        String order = InstrumentationRegistry.getArguments().getString("buffers", "default");
        for (String hint : order.split("-")) {
            assertTrue(hint.equals("default") || hint.equals("interactive") || hint.equals("playback"));
            compareBuffer(folder, hint);
        }
    }

    private void compareBuffer(File folder, String hint) throws Exception {
        try (ActivityScenario<MainActivity> app = ActivityScenario.launch(MainActivity.class)) {
            app.onActivity(a -> {
                web = a.getBridge().getWebView();
                web.getSettings().setMediaPlaybackRequiresUserGesture(false);
            });
            for (int i = 0; i < 150 && !evaluate("typeof window.__go === 'function'").equals("true"); i++) SystemClock.sleep(100);
            if (!hint.equals("default")) evaluate("window.__probeLatency = " + JSONObject.quote(hint));
            try (BufferedReader in = new BufferedReader(new InputStreamReader(instrumentation.getContext().getAssets().open("a13-rendered-audio.js")))) {
                run(in.lines().collect(Collectors.joining("\n")));
            }
            for (boolean mic : new boolean[] {false, true}) {
                String name = mic ? "mic-on" : "mic-off";
                String tag = "a13-" + hint + "-" + name;
                String graphics = "dumpsys gfxinfo " + instrumentation.getTargetContext().getPackageName() + " framestats";
                write(folder, tag + "-gfx-before.txt", shell(graphics));
                run("renderProbe.start(" + mic + ")");
                for (int i = 0; i < 200 && !evaluate("renderProbe.ready()").equals("true"); i++) SystemClock.sleep(80);
                assertEquals("Playback", "true", evaluate("renderProbe.ready()"));
                assertEquals("Microphone state", String.valueOf(mic), evaluate("renderProbe.mic()"));
                SystemClock.sleep(4000);
                write(folder, tag + "-aaudio.txt", shell("dumpsys media.aaudio"));
                JSONObject result = run("renderProbe.finish()").getJSONObject("value");
                write(folder, tag + "-timing.json", result.toString());
                if (hint.equals("default")) {
                    assertEquals("The first play uses song buffering", "playback", result.getString("latencyHint"));
                    assertEquals("No output changes during playback", 0, result.getInt("outputsOpenedDuringPlay"));
                    assertTrue(result.getBoolean("sameOutput"));
                }
                write(folder, tag + "-gfx-after.txt", shell(graphics));
                try (FileOutputStream out = new FileOutputStream(new File(folder, tag + ".webm"))) {
                    for (int offset = 0; offset < result.getInt("length"); offset += 24576) {
                        String encoded = (String) new JSONTokener(evaluate("renderProbe.chunk(" + offset + ")")).nextValue();
                        out.write(Base64.decode(encoded, Base64.DEFAULT));
                    }
                }
            }
            if (hint.equals("default")) {
                JSONObject modes = run("renderProbe.outputModes()").getJSONObject("value");
                write(folder, "song-output-modes.json", modes.toString());
                assertEquals("interactive", modes.getString("liveMic"));
                assertEquals("playback", modes.getString("reopenedSong"));
            }
        }
    }
}
