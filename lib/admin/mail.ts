import "server-only";
import { spawn } from "node:child_process";
import dns from "node:dns/promises";
import net from "node:net";
import tls from "node:tls";
import { errorText, logServer } from "./server-log";

const emailAddress = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const SMTP_TIMEOUT_MS = 15000;
const SENDMAIL_TIMEOUT_MS = 8000;

export type MailAttachment = { filename: string; contentType: string; bytes: Buffer };
export type MailMessage = { to: string[]; subject: string; text: string; attachments?: MailAttachment[] };
export type MailStatus = {
  ready: boolean;
  mode: "smtp" | "sendmail" | "none";
  detail: string;
  reason: string;
};

type MailTrace = {
  info: (message: string) => void;
  error: (message: string) => void;
};

export function mailEnv(value: string | undefined) {
  let text = (value ?? "").replace(/^\uFEFF/, "").trim();
  if (text.length >= 2) {
    const first = text[0];
    const last = text[text.length - 1];
    if ((first === "'" && last === "'") || (first === '"' && last === '"')) {
      text = text.slice(1, -1).trim();
    }
  }
  return text;
}

const trim = mailEnv;

export function smtpUsesTls(port: number, secureFlag = "") {
  if (port === 465) return true;
  if (port === 587) return false;
  const flag = mailEnv(secureFlag).toLowerCase();
  return flag === "1" || flag === "true" || flag === "yes";
}

export function mailFrom() {
  return trim(process.env.IVS_MAIL_FROM) || trim(process.env.IVS_REGISTRATION_FROM);
}

export function mailStatus(): MailStatus {
  const from = mailFrom();
  const smtpHost = trim(process.env.IVS_SMTP_HOST);
  const sendmail = trim(process.env.IVS_SENDMAIL_PATH);
  const user = trim(process.env.IVS_SMTP_USER);
  const pass = trim(process.env.IVS_SMTP_PASS);
  if (smtpHost) {
    if (!from || !emailAddress.test(from)) {
      return { ready: false, mode: "smtp", detail: smtpHost, reason: "Не задан корректный адрес отправителя IVS_MAIL_FROM." };
    }
    if (user && !pass) {
      return { ready: false, mode: "smtp", detail: smtpHost, reason: "Задан логин SMTP, но нет пароля IVS_SMTP_PASS. После правки перезапустите сайт." };
    }
    return { ready: true, mode: "smtp", detail: smtpHost, reason: "" };
  }
  if (sendmail.startsWith("/") && from && emailAddress.test(from)) {
    return { ready: true, mode: "sendmail", detail: sendmail, reason: "" };
  }
  return { ready: false, mode: "none", detail: "", reason: "Почта на сервере ещё не настроена. Заявки сохраняются, письма не уходят." };
}

export function publicOrigin() {
  return trim(process.env.IVS_PUBLIC_ORIGIN).replace(/\/$/, "");
}

function encodeHeader(value: string) {
  return "=?UTF-8?B?" + Buffer.from(value).toString("base64") + "?=";
}

function wrapBase64(value: Buffer | string) {
  const raw = Buffer.isBuffer(value) ? value.toString("base64") : Buffer.from(value).toString("base64");
  return raw.match(/.{1,76}/g)?.join("\r\n") || "";
}

function safeName(value: string) {
  return value.replace(/["\r\n]/g, "").slice(0, 120) || "file";
}

function smtpReply(text: string) {
  return text.replace(/\s+/g, " ").trim().slice(0, 500);
}

function smtpRejectDetail(stage: string, reply?: { code: number; text: string }, clientError = "") {
  const code = reply ? String(reply.code) : "нет";
  const server = reply ? smtpReply(reply.text) : "";
  if (server) return "этап " + stage + ", код " + code + ", ответ сервера: " + server;
  const client = clientError.replace(/\s+/g, " ").trim();
  return "этап " + stage + ", код нет, ответ сервера пуст" + (client ? ", ошибка клиента: " + client : "");
}

function failSmtp(stage: string, step: string, reply?: { code: number; text: string }): never {
  throw new Error(smtpRejectDetail(stage, reply) + ". " + step);
}

function withRawReason(summary: string, raw: string) {
  const detail = raw.replace(/\s+/g, " ").trim().slice(0, 800);
  if (!detail) return summary;
  if (summary.includes(detail)) return summary;
  return summary.replace(/\.$/, "") + ". " + detail;
}

export function mailErrorMessage(error: unknown) {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  const text = raw.replace(/\s+/g, " ").trim();
  const lower = text.toLowerCase();
  if (!text) return "Письмо не ушло. Почтовый сервер не вернул причину.";
  if (text.startsWith("Письмо не ушло.")) return text.slice(0, 800);
  if (/этап /i.test(text) && /код /i.test(text)) {
    return withRawReason("Письмо не ушло.", text);
  }
  if (/enotfound|getaddrinfo|не найден адрес/i.test(text)) {
    return withRawReason("Письмо не ушло. Не найден адрес почтового сервера. Проверьте IVS_SMTP_HOST.", text);
  }
  if (/econnrefused|отказал в соединении/i.test(text)) {
    return withRawReason("Письмо не ушло. Почтовый сервер отказал в соединении. Проверьте хост, порт и доступ с сервера сайта.", text);
  }
  if (/etimedout|не ответил|timeout/i.test(text)) {
    return withRawReason("Письмо не ушло. Почтовый сервер не ответил. Проверьте хост, порт и доступ с сервера сайта.", text);
  }
  if (/econnreset|оборвал|закрыл соединение/i.test(text)) {
    return withRawReason("Письмо не ушло. Соединение с почтовым сервером оборвалось. Проверьте порт 465 или 587 и доступ с сервера сайта.", text);
  }
  if (/certificate|cert_|unable to verify|altname|self[- ]signed|сертификат/i.test(lower)) {
    return withRawReason("Письмо не ушло. Сертификат почтового сервера не подошёл.", text);
  }
  if (/^535\b|authentication|логин|парол/i.test(text) || /вход на почтовый сервер/i.test(text)) {
    return withRawReason("Письмо не ушло. Почтовый сервер не принял логин или пароль.", text);
  }
  return withRawReason("Письмо не ушло.", text);
}

function mailTrace(): MailTrace {
  return {
    info: (message) => logServer("info", "mail", message),
    error: (message) => logServer("error", "mail", message),
  };
}

function classifyMailFailure(error: unknown) {
  const text = errorText(error).toLowerCase();
  if (/enotfound|eai_again|getaddrinfo|не найден адрес/.test(text)) return "DNS";
  if (/econnrefused|отказал в соединении/.test(text)) return "connection refused";
  if (/econnreset|оборвал|закрыл соединение/.test(text)) return "connection reset";
  if (/\b[45]\d\d\b/.test(text) || /этап /.test(text)) return "smtp reject";
  if (/etimedout|timeout|не ответил|таймаут/.test(text)) return "timeout";
  if (/certificate|cert_|unable to verify|altname|self[- ]signed|сертификат/.test(text)) return "certificate";
  return "send";
}

function buildMessage(from: string, message: MailMessage) {
  const recipients = [...new Set(message.to.map((item) => item.trim()).filter((item) => emailAddress.test(item)))];
  if (!recipients.length) throw new Error("Не указаны адресаты письма");
  const boundary = "ivs-" + Date.now().toString(16);
  const headers = [
    "From: " + from,
    "To: " + recipients.join(", "),
    "Subject: " + encodeHeader(message.subject),
    "Date: " + new Date().toUTCString(),
    "MIME-Version: 1.0",
  ];
  if (!message.attachments?.length) {
    return {
      recipients,
      raw: [...headers, "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", wrapBase64(message.text), ""].join("\r\n"),
    };
  }
  const parts = [
    "--" + boundary,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    wrapBase64(message.text),
  ];
  for (const file of message.attachments) {
    const filename = safeName(file.filename);
    parts.push(
      "--" + boundary,
      "Content-Type: " + file.contentType + "; name=\"" + filename + "\"",
      "Content-Transfer-Encoding: base64",
      "Content-Disposition: attachment; filename=\"" + filename + "\"",
      "",
      wrapBase64(file.bytes),
    );
  }
  parts.push("--" + boundary + "--", "");
  return {
    recipients,
    raw: [...headers, "Content-Type: multipart/mixed; boundary=\"" + boundary + "\"", "", ...parts].join("\r\n"),
  };
}

function smtpReader(socket: net.Socket) {
  let buffer = "";
  let closed = false;
  const replies: Array<{ code: number; text: string }> = [];
  const pending: Array<{
    resolve: (value: { code: number; text: string }) => void;
    reject: (error: Error) => void;
  }> = [];
  const deliver = (reply: { code: number; text: string }) => {
    const waiter = pending.shift();
    if (waiter) waiter.resolve(reply);
    else replies.push(reply);
  };
  const fail = (error: Error) => {
    while (pending.length) pending.shift()?.reject(error);
  };
  const flush = (final = false) => {
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    let chunk = "";
    for (const line of lines) {
      chunk += line + "\n";
      if (/^\d{3} /.test(line)) {
        deliver({ code: Number(line.slice(0, 3)), text: chunk });
        chunk = "";
      }
    }
    if (final && buffer.trim()) {
      const line = buffer.replace(/\r$/, "");
      const last = (chunk + line).trim();
      buffer = "";
      if (/^\d{3} /.test(line) || /^\d{3}$/.test(line.trim())) {
        deliver({ code: Number(line.slice(0, 3)), text: last });
      } else {
        buffer = last;
      }
    }
  };
  const onData = (part: Buffer | string) => {
    buffer += part.toString("utf8");
    flush();
  };
  const shutdown = (error: Error) => {
    if (closed) return;
    closed = true;
    flush(true);
    if (!pending.length) return;
    const leftover = smtpReply(buffer);
    fail(new Error(leftover
      ? error.message + ". Неполный ответ: " + leftover
      : error.message));
  };
  const onError = (error: Error) => shutdown(error);
  const onClose = () => shutdown(new Error("Почтовый сервер закрыл соединение"));
  socket.on("data", onData);
  socket.on("error", onError);
  socket.on("end", onClose);
  socket.on("close", onClose);
  const next = () => new Promise<{ code: number; text: string }>((resolve, reject) => {
    const ready = replies.shift();
    if (ready) resolve(ready);
    else if (closed) {
      const leftover = smtpReply(buffer);
      reject(new Error(leftover
        ? "Почтовый сервер закрыл соединение. Неполный ответ: " + leftover
        : "Почтовый сервер закрыл соединение"));
    } else pending.push({ resolve, reject });
  });
  const dispose = () => {
    socket.off("data", onData);
    socket.off("error", onError);
    socket.off("end", onClose);
    socket.off("close", onClose);
  };
  return { next, dispose };
}

async function smtpCommand(
  socket: net.Socket,
  next: () => Promise<{ code: number; text: string }>,
  command: string | null,
  ok: number[],
  stage: string,
  step: string,
  trace: MailTrace,
  logLabel?: string,
) {
  if (command !== null) {
    socket.write(command + "\r\n");
    trace.info("клиент: " + (logLabel ?? command));
  }
  let response: { code: number; text: string };
  try {
    response = await next();
  } catch (error) {
    const detail = smtpRejectDetail(stage, undefined, errorText(error));
    trace.error("отказ SMTP: " + detail);
    throw new Error(detail + ". " + step);
  }
  const line = "сервер: " + smtpReply(response.text);
  if (!ok.includes(response.code)) {
    const detail = smtpRejectDetail(stage, response);
    trace.error("отказ SMTP: " + detail);
    failSmtp(stage, step, response);
  }
  trace.info(line);
  return response;
}

function connectError(error: unknown, host: string, port: number) {
  const err = error instanceof Error ? error : new Error(String(error ?? ""));
  const code = "code" in err && typeof err.code === "string" ? err.code + " " : "";
  const text = (err.message || String(error ?? "")).trim();
  return new Error("Не удалось подключиться к " + host + ":" + port + ". " + (code + text).trim());
}

function tlsOptions(host: string, port?: number) {
  return net.isIP(host) ? { host, port } : { host, port, servername: host };
}

async function lookupHost(host: string, port: number, trace: MailTrace) {
  if (net.isIP(host)) {
    trace.info("DNS: адрес задан как IP " + host);
    return;
  }
  try {
    const found = await dns.lookup(host);
    trace.info("DNS: " + host + " → " + found.address + " IPv" + found.family);
  } catch (error) {
    trace.error("DNS: " + host + " не найден. " + errorText(error));
    throw connectError(error, host, port);
  }
}

async function openSocket(host: string, port: number, secure: boolean, trace: MailTrace) {
  const socket = secure ? tls.connect(tlsOptions(host, port)) : net.connect({ host, port });
  socket.setTimeout(SMTP_TIMEOUT_MS, () => {
    trace.error("таймаут " + SMTP_TIMEOUT_MS + " мс при соединении с " + host + ":" + port);
    socket.destroy(new Error("Почтовый сервер не ответил"));
  });
  try {
    await new Promise<void>((resolve, reject) => {
      socket.once(secure ? "secureConnect" : "connect", () => resolve());
      socket.once("error", reject);
    });
  } catch (error) {
    socket.destroy();
    throw connectError(error, host, port);
  }
  if (secure && socket instanceof tls.TLSSocket) {
    const cipher = socket.getCipher();
    trace.info("TLS установлен" + (cipher?.name ? ", шифр " + cipher.name : "") + (socket.authorized ? "" : ", сертификат не подтверждён"));
  } else {
    trace.info("TCP соединение установлено с " + host + ":" + port);
  }
  return socket;
}

async function upgradeTls(socket: net.Socket, host: string, port: number, trace: MailTrace) {
  const secure = tls.connect({ socket, ...tlsOptions(host) });
  secure.setTimeout(SMTP_TIMEOUT_MS, () => {
    trace.error("таймаут " + SMTP_TIMEOUT_MS + " мс при STARTTLS с " + host + ":" + port);
    secure.destroy(new Error("Почтовый сервер не ответил"));
  });
  try {
    await new Promise<void>((resolve, reject) => {
      secure.once("secureConnect", () => resolve());
      secure.once("error", reject);
    });
  } catch (error) {
    secure.destroy();
    throw connectError(error, host, port);
  }
  const cipher = secure.getCipher();
  trace.info("STARTTLS: шифрование включено" + (cipher?.name ? ", шифр " + cipher.name : "") + (secure.authorized ? "" : ", сертификат не подтверждён"));
  return secure;
}

function smtpHeloName() {
  const domain = mailFrom().split("@")[1];
  return domain || "ivs-site.local";
}

async function smtpAuth(
  socket: net.Socket,
  next: () => Promise<{ code: number; text: string }>,
  user: string,
  pass: string,
  ehlo: string,
  trace: MailTrace,
) {
  const caps = ehlo.toUpperCase();
  const plainOnly = /\bAUTH\b[^\n]*\bPLAIN\b/.test(caps) && !/\bLOGIN\b/.test(caps);
  if (!plainOnly) {
    socket.write("AUTH LOGIN\r\n");
    trace.info("клиент: AUTH LOGIN");
    let challenge: { code: number; text: string };
    try {
      challenge = await next();
    } catch (error) {
      const detail = smtpRejectDetail("AUTH", undefined, errorText(error));
      trace.error("отказ SMTP: " + detail);
      throw new Error(detail + ". Вход на почтовый сервер не удался");
    }
    trace.info("сервер: " + smtpReply(challenge.text));
    if (challenge.code === 334) {
      await smtpCommand(socket, next, Buffer.from(user).toString("base64"), [334], "AUTH", "Почтовый сервер не принял логин", trace, "AUTH LOGIN имя пользователя скрыто");
      await smtpCommand(socket, next, Buffer.from(pass).toString("base64"), [235], "AUTH", "Вход на почтовый сервер не удался", trace, "AUTH LOGIN пароль скрыт");
      trace.info("AUTH: вход принят");
      return;
    }
    if (challenge.code === 235) {
      trace.info("AUTH: вход принят");
      return;
    }
    if (![500, 502, 504].includes(challenge.code)) {
      const detail = smtpRejectDetail("AUTH", challenge);
      trace.error("отказ SMTP: " + detail);
      failSmtp("AUTH", "Вход на почтовый сервер не удался", challenge);
    }
    trace.info("AUTH LOGIN недоступен, пробуем AUTH PLAIN");
  } else {
    trace.info("AUTH: сервер объявил только PLAIN");
  }
  const token = Buffer.from("\u0000" + user + "\u0000" + pass).toString("base64");
  await smtpCommand(socket, next, "AUTH PLAIN " + token, [235], "AUTH", "Вход на почтовый сервер не удался", trace, "AUTH PLAIN данные скрыты");
  trace.info("AUTH: вход принят");
}

async function sendSmtp(from: string, recipients: string[], raw: string, trace: MailTrace) {
  const host = trim(process.env.IVS_SMTP_HOST);
  const port = Number(trim(process.env.IVS_SMTP_PORT) || "587");
  const user = trim(process.env.IVS_SMTP_USER);
  const pass = trim(process.env.IVS_SMTP_PASS);
  const secure = smtpUsesTls(port, process.env.IVS_SMTP_SECURE);
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Некорректная настройка SMTP");

  trace.info(
    "SMTP " + host + ":" + port +
    ", TLS сразу: " + (secure ? "да" : "нет") +
    ", STARTTLS: " + (secure ? "нет" : "да") +
    ", таймаут " + SMTP_TIMEOUT_MS + " мс" +
    ", логин: " + (user ? "задан" : "нет"),
  );
  let stage = "connect";
  let socket: net.Socket | undefined;
  let reader: ReturnType<typeof smtpReader> | undefined;
  try {
    await lookupHost(host, port, trace);
    socket = await openSocket(host, port, secure, trace);
    reader = smtpReader(socket);
    let next = reader.next;
    stage = "greeting";
    const greeting = await smtpCommand(socket, next, null, [220], "greeting", "Почтовый сервер не поздоровался", trace);
    trace.info("приветствие SMTP: " + smtpReply(greeting.text));
    stage = "EHLO";
    let ehlo = await smtpCommand(socket, next, "EHLO " + smtpHeloName(), [250], "EHLO", "Почтовый сервер отклонил EHLO", trace);
    if (!secure) {
      stage = "STARTTLS";
      await smtpCommand(socket, next, "STARTTLS", [220], "STARTTLS", "Почтовый сервер не включил шифрование", trace);
      reader.dispose();
      socket = await upgradeTls(socket, host, port, trace);
      reader = smtpReader(socket);
      next = reader.next;
      stage = "EHLO";
      ehlo = await smtpCommand(socket, next, "EHLO " + smtpHeloName(), [250], "EHLO", "Почтовый сервер отклонил EHLO", trace);
    }
    stage = "AUTH";
    if (user) await smtpAuth(socket, next, user, pass, ehlo.text, trace);
    else trace.info("AUTH: логин не задан, вход не выполняется");
    stage = "MAIL FROM";
    await smtpCommand(socket, next, "MAIL FROM:<" + from + ">", [250], "MAIL FROM", "Почтовый сервер не принял отправителя", trace);
    for (const recipient of recipients) {
      stage = "RCPT TO";
      await smtpCommand(socket, next, "RCPT TO:<" + recipient + ">", [250, 251], "RCPT TO", "Почтовый сервер не принял получателя " + recipient, trace);
    }
    stage = "DATA";
    await smtpCommand(socket, next, "DATA", [354], "DATA", "Почтовый сервер не принял письмо", trace);
    socket.write(raw.replace(/^\./gm, "..") + "\r\n.\r\n");
    trace.info("клиент: тело письма передано, без содержимого в журнале");
    await smtpCommand(socket, next, null, [250], "DATA", "Почтовый сервер не сохранил письмо", trace);
    socket.write("QUIT\r\n");
    trace.info("клиент: QUIT");
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error ?? "");
    if (!/этап /i.test(text)) {
      const detail = smtpRejectDetail(stage, undefined, errorText(error));
      trace.error("отказ SMTP: " + detail);
      throw new Error(detail);
    }
    throw error;
  } finally {
    reader?.dispose();
    socket?.end();
  }
}

async function sendSendmail(raw: string, trace: MailTrace) {
  const executable = trim(process.env.IVS_SENDMAIL_PATH);
  if (!executable.startsWith("/")) throw new Error("Некорректная настройка почтового транспорта");
  trace.info("sendmail " + executable + ", таймаут " + SENDMAIL_TIMEOUT_MS + " мс");
  await new Promise<void>((resolve, reject) => {
    const child = spawn(/*turbopackIgnore: true*/ executable, ["-t", "-oi"], { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => { stdout += chunk.toString("utf8"); });
    child.stderr.on("data", (chunk) => { stderr += chunk.toString("utf8"); });
    const timer = setTimeout(() => {
      child.kill();
      const detail = smtpRejectDetail("sendmail", undefined, "Почтовый сервер не ответил");
      trace.error("отказ SMTP: " + detail);
      reject(new Error(detail));
    }, SENDMAIL_TIMEOUT_MS);
    child.once("error", (error) => {
      clearTimeout(timer);
      const detail = smtpRejectDetail("sendmail", undefined, errorText(error));
      trace.error("отказ SMTP: " + detail);
      reject(new Error(detail));
    });
    child.stdin.on("error", (error) => {
      clearTimeout(timer);
      const detail = smtpRejectDetail("sendmail", undefined, errorText(error));
      trace.error("отказ SMTP: " + detail);
      reject(new Error(detail));
    });
    child.once("close", (code) => {
      clearTimeout(timer);
      const detail = (stdout + " " + stderr).replace(/\s+/g, " ").trim().slice(0, 800);
      if (code === 0) {
        trace.info("sendmail завершился с кодом 0" + (detail ? ". " + detail : ""));
        resolve();
        return;
      }
      const message = detail
        ? "этап sendmail, код " + String(code ?? "нет") + ", ответ сервера: " + detail
        : "этап sendmail, код " + String(code ?? "нет") + ", ответ сервера пуст";
      trace.error("отказ SMTP: " + message);
      reject(new Error(message));
    });
    child.stdin.end(raw);
  });
}

export async function sendMail(message: MailMessage) {
  const started = Date.now();
  const status = mailStatus();
  const from = mailFrom();
  const trace = mailTrace();
  const recipientCount = [...new Set(message.to.map((item) => item.trim()).filter((item) => emailAddress.test(item)))].length;
  trace.info(
    "попытка отправки: транспорт=" + status.mode +
    (status.detail ? ", адрес=" + status.detail : "") +
    ", порт=" + (status.mode === "smtp" ? (trim(process.env.IVS_SMTP_PORT) || "587") : "—") +
    ", отправитель=" + (from || "не задан") +
    ", получателей=" + recipientCount +
    ", тема=" + message.subject.slice(0, 80),
  );
  try {
    if (!status.ready || !from) throw new Error(status.reason || "Почта на сервере ещё не настроена");
    const built = buildMessage(from, message);
    if (status.mode === "smtp") await sendSmtp(from, built.recipients, built.raw, trace);
    else await sendSendmail(built.raw, trace);
    trace.info("успех за " + (Date.now() - started) + " мс, получателей=" + built.recipients.length);
  } catch (error) {
    const detail = errorText(error);
    trace.error("ошибка (" + classifyMailFailure(error) + "): " + mailErrorMessage(error) + (detail ? " | " + detail : " | ответ сервера пуст"));
    throw error;
  }
}
