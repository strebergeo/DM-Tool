package main

import (
	"crypto/sha256"
	_ "embed"
	"encoding/hex"
	"fmt"
	"net"
	"net/http"
	"os"
	"os/exec"
	"runtime"
	"strings"
	"sync/atomic"
	"time"
)

//go:embed app.html
var appHTML string

const heartbeatScript = `<script>(function(){function p(){fetch('/__ping',{cache:'no-store'}).catch(function(){})}p();setInterval(p,10000);})();</script>`

// Version = Prüfsumme der eingebetteten App. Unterschiedliche Builds erkennen einander daran.
var version = func() string { h := sha256.Sum256([]byte(appHTML)); return hex.EncodeToString(h[:6]) }()

var quitCh = make(chan struct{}, 1)
var lastPing atomic.Int64
var everPinged atomic.Bool

// Feste Ports, damit die gespeicherten Daten (localStorage) immer am selben Ort liegen.
var ports = []int{47831, 47832, 47833, 47834, 47835}

func handler() http.Handler {
	page := strings.Replace(appHTML, "</head>", heartbeatScript+"</head>", 1)
	mux := http.NewServeMux()
	mux.HandleFunc("/__ping", func(w http.ResponseWriter, r *http.Request) {
		lastPing.Store(time.Now().UnixNano())
		everPinged.Store(true)
		w.Header().Set("X-Meisterschirm", version)
		w.WriteHeader(http.StatusNoContent)
	})
	// Eine neuere exe darf eine ältere beenden (nur mit Spezial-Header: Webseiten können das nicht auslösen)
	mux.HandleFunc("/__quit", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost || r.Header.Get("X-Meisterschirm-Quit") != "1" {
			http.Error(w, "nope", http.StatusForbidden)
			return
		}
		w.WriteHeader(http.StatusNoContent)
		select {
		case quitCh <- struct{}{}:
		default:
		}
	})
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		fmt.Fprint(w, page)
	})
	return mux
}

// Läuft auf dem Port schon eine Instanz von uns? Liefert deren Version ("" = keine).
func runningVersion(port int) string {
	c := http.Client{Timeout: 700 * time.Millisecond}
	resp, err := c.Get(fmt.Sprintf("http://127.0.0.1:%d/__ping", port))
	if err != nil {
		return ""
	}
	defer resp.Body.Close()
	return resp.Header.Get("X-Meisterschirm")
}

// Ältere Instanz (anderer Build) bitten, sich zu beenden, und warten bis der Port frei ist.
func replaceOld(port int) bool {
	req, _ := http.NewRequest(http.MethodPost, fmt.Sprintf("http://127.0.0.1:%d/__quit", port), nil)
	req.Header.Set("X-Meisterschirm-Quit", "1")
	c := http.Client{Timeout: 1500 * time.Millisecond}
	if resp, err := c.Do(req); err == nil {
		resp.Body.Close()
	}
	for i := 0; i < 30; i++ {
		time.Sleep(100 * time.Millisecond)
		if runningVersion(port) == "" {
			return true
		}
	}
	return false
}

func main() {
	var ln net.Listener
	var port int
	for _, p := range ports {
		if v := runningVersion(p); v != "" {
			if v == version {
				openApp(fmt.Sprintf("http://127.0.0.1:%d/", p))
				return
			}
			// Anderer Build läuft noch: ablösen, damit wirklich die neue Version startet
			if !replaceOld(p) {
				// Sehr alte Version ohne Beenden-Funktion: deren Seite öffnen (verhindert Datenverlust durch neuen Port)
				openApp(fmt.Sprintf("http://127.0.0.1:%d/", p))
				return
			}
		}
		l, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", p))
		if err == nil {
			ln, port = l, p
			break
		}
	}
	if ln == nil { // alle Ports belegt: irgendeinen freien nehmen
		l, err := net.Listen("tcp", "127.0.0.1:0")
		if err != nil {
			os.Exit(1)
		}
		ln = l
		port = l.Addr().(*net.TCPAddr).Port
	}

	go http.Serve(ln, handler())
	time.Sleep(150 * time.Millisecond)
	openApp(fmt.Sprintf("http://127.0.0.1:%d/", port))

	// Beenden, sobald kein Fenster mehr offen ist (kein Lebenszeichen mehr).
	start := time.Now()
	for {
		select {
		case <-quitCh:
			time.Sleep(300 * time.Millisecond)
			return
		case <-time.After(5 * time.Second):
		}
		if !everPinged.Load() {
			if time.Since(start) > 90*time.Second {
				return
			}
			continue
		}
		if time.Since(time.Unix(0, lastPing.Load())) > 3*time.Minute {
			return
		}
	}
}

func openApp(url string) {
	switch runtime.GOOS {
	case "windows":
		// Edge (auf jedem Windows 10/11 vorhanden) oder Chrome als eigenes App-Fenster ohne Adressleiste
		cands := []string{
			os.Getenv("ProgramFiles(x86)") + `\Microsoft\Edge\Application\msedge.exe`,
			os.Getenv("ProgramFiles") + `\Microsoft\Edge\Application\msedge.exe`,
			os.Getenv("ProgramFiles") + `\Google\Chrome\Application\chrome.exe`,
			os.Getenv("ProgramFiles(x86)") + `\Google\Chrome\Application\chrome.exe`,
			os.Getenv("LocalAppData") + `\Google\Chrome\Application\chrome.exe`,
		}
		for _, c := range cands {
			if _, err := os.Stat(c); err == nil {
				if exec.Command(c, "--app="+url, "--window-size=1500,950").Start() == nil {
					return
				}
			}
		}
		exec.Command("rundll32", "url.dll,FileProtocolHandler", url).Start()
	case "darwin":
		exec.Command("open", url).Start()
	default:
		exec.Command("xdg-open", url).Start()
	}
}
