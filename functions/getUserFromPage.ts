export async function getUserFromPage(tabId: number): Promise<any> {
  const [inj] = await chrome.scripting.executeScript<
    [{ ok: boolean; data?: any; error?: string }]
  >({
    target: { tabId },
    world: "MAIN",
    func: async () => {
      const safeJsonParse = (v: any) => {
        try {
          return JSON.parse(v);
        } catch {
          return v;
        }
      };

      // 1) Try NextAuth session endpoint (default path)
      const tryFetchSession = async () => {
        const candidates = ["/api/auth/session"]; // add alternates here if your app uses a custom basePath
        for (const path of candidates) {
          try {
            const ctrl = new AbortController();
            const to = setTimeout(() => ctrl.abort(), 5000);
            const res = await fetch(path, {
              credentials: "include",
              signal: ctrl.signal,
            });
            clearTimeout(to);
            if (
              res.ok &&
              res.headers.get("content-type")?.includes("application/json")
            ) {
              const json = await res.json();
              if (json && typeof json === "object")
                return { source: path, json };
            }
          } catch {
            /* ignore and continue */
          }
        }
        return null;
      };

      const sessionResp = await tryFetchSession();

      // 2) Extra fallbacks (local/session storage, globals, __NEXT_DATA__, JSON scripts)
      // const tryGet = (store: Storage, keys: string[]) => {
      //   const out: Record<string, any> = {};
      //   for (const k of keys) {
      //     try {
      //       const v = store.getItem(k);
      //       if (v != null) out[k] = safeJsonParse(v);
      //     } catch {}
      //   }
      //   return out;
      // };
      // const dumpStorage = (store: Storage) => {
      //   const out: Record<string, any> = {};
      //   try {
      //     for (let i = 0; i < store.length; i++) {
      //       const key = store.key(i)!;
      //       out[key] = safeJsonParse(store.getItem(key));
      //     }
      //   } catch {}
      //   return out;
      // };

      // const sessionKnown = (() => {
      //   try {
      //     return tryGet(sessionStorage, [
      //       "user",
      //       "currentUser",
      //       "session",
      //       "auth",
      //     ]);
      //   } catch {
      //     return {};
      //   }
      // })();
      // const localKnown = (() => {
      //   try {
      //     return tryGet(localStorage, [
      //       "user",
      //       "currentUser",
      //       "session",
      //       "auth",
      //       "token",
      //     ]);
      //   } catch {
      //     return {};
      //   }
      // })();
      // const sessionAll = (() => {
      //   try {
      //     return dumpStorage(sessionStorage);
      //   } catch {
      //     return {};
      //   }
      // })();
      // const localAll = (() => {
      //   try {
      //     return dumpStorage(localStorage);
      //   } catch {
      //     return {};
      //   }
      // })();

      const w: any = window;
      // const globals = [
      //   w.__USER__,
      //   w.currentUser,
      //   w.USER,
      //   w.__INITIAL_STATE__?.user,
      //   w.__INITIAL_STATE__?.auth?.user,
      //   w.__NEXT_DATA__?.props?.pageProps?.session?.user,
      //   w.__NEXT_DATA__?.props?.pageProps?.user,
      // ].filter(Boolean);

      const jsonBlobs: any[] = [];
      try {
        const next = document.getElementById(
          "__NEXT_DATA__"
        ) as HTMLScriptElement | null;
        if (next?.textContent)
          jsonBlobs.push({
            source: "__NEXT_DATA__",
            value: safeJsonParse(next.textContent),
          });
        document
          .querySelectorAll('script[type="application/json"]')
          .forEach((el) => {
            const id = (el as HTMLElement).id || "json-script";
            const txt = el.textContent?.trim();
            if (txt) {
              try {
                jsonBlobs.push({ source: id, value: safeJsonParse(txt) });
              } catch {}
            }
          });
      } catch {}

      // const pickUser = (...sources: any[]) => {
      //   const isUserish = (o: any) =>
      //     o &&
      //     typeof o === "object" &&
      //     ("email" in o || "name" in o || typeof o?.id !== "undefined");
      //   for (const s of sources) {
      //     if (!s) continue;
      //     if (isUserish(s)) return s;
      //     for (const path of [
      //       "user",
      //       "currentUser",
      //       "session.user",
      //       "props.pageProps.user",
      //       "props.pageProps.session.user",
      //       "data.user",
      //     ]) {
      //       try {
      //         const v = path
      //           .split(".")
      //           .reduce((acc: any, k) => (acc ? acc[k] : undefined), s);
      //         if (isUserish(v)) return v;
      //       } catch {}
      //     }
      //   }
      //   return null;
      // };

      // const nextAuthUser = sessionResp?.json?.user || null;
      // const guessedUser = pickUser(
      //   nextAuthUser,
      //   ...globals,
      //   ...jsonBlobs.map((b) => b.value),
      //   sessionKnown,
      //   localKnown,
      //   sessionAll,
      //   localAll
      // );

      return {
        ok: true,
        data: {
          url: location.href,
          nextAuth: sessionResp, // { source, json } or null
          // user: nextAuthUser || guessedUser || null,
          // found: {
          //   sessionKnown,
          //   localKnown,
          //   globals,
          //   jsonBlobsInfo: jsonBlobs.map((b) => b.source),
          // },
        },
      };
    },
  });

  if (!inj?.result?.ok)
    throw new Error(inj?.result?.error || "Injection failed");
  return inj.result.data;
}
