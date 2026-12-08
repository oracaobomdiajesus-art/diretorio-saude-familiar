// Protege todo o site com uma senha.
// A senha NÃO fica no código: ela é guardada no Cloudflare como "Secret" com o nome SENHA.

const COOKIE = "dsf_sessao";
const DIAS = 30;

async function hash(texto) {
  const dados = new TextEncoder().encode(texto);
  const digest = await crypto.subtle.digest("SHA-256", dados);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function iguais(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function lerCookie(request, nome) {
  const cookies = request.headers.get("Cookie") || "";
  for (const parte of cookies.split(";")) {
    const [k, ...v] = parte.trim().split("=");
    if (k === nome) return v.join("=");
  }
  return null;
}

function paginaLogin(erro) {
  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Diretório Saúde Familiar</title>
<link rel="stylesheet" href="/estilo.css">
</head>
<body>
<main class="cartao login">
  <h1>🩺 Diretório Saúde Familiar</h1>
  <p>Digite a senha da família para entrar.</p>
  <form method="POST" action="/entrar">
    <input type="password" name="senha" placeholder="Senha" autofocus required autocomplete="current-password">
    <button type="submit">Entrar</button>
  </form>
  ${erro ? '<p class="erro">Senha incorreta. Tente de novo.</p>' : ""}
</main>
</body>
</html>`;
  return new Response(html, {
    status: erro ? 401 : 200,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // O estilo pode carregar sem senha (só cores e fontes, nada da família).
    if (url.pathname === "/estilo.css") return env.ASSETS.fetch(request);

    if (!env.SENHA) {
      return new Response("Site ainda sem senha configurada. Crie o Secret SENHA no Cloudflare.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    const token = await hash("dsf:" + env.SENHA);

    if (url.pathname === "/sair") {
      return new Response(null, {
        status: 302,
        headers: { Location: "/", "Set-Cookie": `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` },
      });
    }

    if (url.pathname === "/entrar" && request.method === "POST") {
      const form = await request.formData();
      const digitada = String(form.get("senha") || "");
      if (iguais(await hash("dsf:" + digitada), token)) {
        return new Response(null, {
          status: 302,
          headers: {
            Location: "/",
            "Set-Cookie": `${COOKIE}=${token}; Path=/; Max-Age=${DIAS * 86400}; HttpOnly; Secure; SameSite=Lax`,
          },
        });
      }
      return paginaLogin(true);
    }

    const cookie = lerCookie(request, COOKIE);
    if (!cookie || !iguais(cookie, token)) return paginaLogin(false);

    const resp = await env.ASSETS.fetch(request);
    const r = new Response(resp.body, resp);
    r.headers.set("Cache-Control", "no-store");
    r.headers.set("X-Robots-Tag", "noindex, nofollow");
    return r;
  },
};
