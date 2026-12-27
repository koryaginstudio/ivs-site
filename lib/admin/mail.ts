import "server-only";
import { spawn } from "node:child_process";
import net from "node:net";
import tls from "node:tls";

const emailAddress = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

export type MailAttachment = { filename: string; contentType: string; bytes: Buffer };
export type MailMessage = { to: string[]; subject: string; text: string; attachments?: MailAttachment[] };

const trim = (value: string | undefined) => value?.trim() || "";

export function mailFrom() {
  return trim(process.env.IVS_MAIL_FROM) || trim(process.env.IVS_REGISTRATION_FROM);
}

export function mailStatus() {
  const from = mailFrom();
  const smtpHost = trim(process.env.IVS_SMTP_HOST);
  const sendmail = trim(process.env.IVS_SENDMAIL_PATH);
  if (smtpHost && from && emailAddress.test(from)) return { ready: true, mode: "smtp" as const, detail: smtpHost };
  if (sendmail.startsWith("/") && from && emailAddress.test(from)) return { ready: true, mode: "sendmail" as const, detail: sendmail };
  return { ready: false, mode: "none" as const, detail: "" };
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

function buildMessage(from: string, message: MailMessage) {
  const recipients = [...new Set(message.to.map((item) => item.trim()).filter((item) => emailAddress.test(item)))];
  if (!recipients.length) throw new Error("Не указаны адресаты письма");
  const boundary = "ivs-" + Date.now().toString(16);
  const headers = [
    "From: " + from,
    "To: " + recipients.join(", "),
    "Subject: " + encodeHeader(message.subject),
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
  const replies: Array<{ code: number; text: string }> = [];
  const waiters: Array<(value: { code: number; text: string }) => void> = [];
  const failers: Array<(error: Error) => void> = [];
  const fail = (error: Error) => {
    while (failers.length) failers.shift()?.(error);
  };
  const flush = () => {
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    let chunk = "";
    for (const line of lines) {
      chunk += line + "\n";
      if (/^\d{3} /.test(line)) {
        const reply = { code: Number(line.slice(0, 3)), text: chunk };
        const waiter = waiters.shift();
        if (waiter) waiter(reply);
        else replies.push(reply);
        chunk = "";
      }
    }
  };
  socket.on("data", (part) => {
    buffer += part.toString("utf8");
    flush();
  });
  socket.on("error", (error) => fail(error));
  socket.on("close", () => fail(new Error("Почтовый сервер закрыл соединение")));
  const next = () => new Promise<{ code: number; text: string }>((resolve, reject) => {
    const ready = replies.shift();
    if (ready) resolve(ready);
    else {
      waiters.push(resolve);
      failers.push(reject);
    }
  });
  return next;
}

async function smtpCommand(socket: net.Socket, next: () => Promise<{ code: number; text: string }>, command: string | null, ok: number[]) {
  if (command !== null) socket.write(command + "\r\n");
  const response = await next();
  if (!ok.includes(response.code)) throw new Error("Почтовый сервер отклонил сообщение");
  return response;
}

async function openSocket(host: string, port: number, secure: boolean) {
  const socket = secure ? tls.connect({ host, port, servername: host }) : net.connect({ host, port });
  socket.setTimeout(15000, () => socket.destroy(new Error("Почтовый сервер не ответил")));
  await new Promise<void>((resolve, reject) => {
    socket.once(secure ? "secureConnect" : "connect", () => resolve());
    socket.once("error", reject);
  });
  return socket;
}

async function upgradeTls(socket: net.Socket, host: string) {
  const secure = tls.connect({ socket, servername: host });
  secure.setTimeout(15000, () => secure.destroy(new Error("Почтовый сервер не ответил")));
  await new Promise<void>((resolve, reject) => {
    secure.once("secureConnect", () => resolve());
    secure.once("error", reject);
  });
  return secure;
}

async function sendSmtp(from: string, recipients: string[], raw: string) {
  const host = trim(process.env.IVS_SMTP_HOST);
  const port = Number(trim(process.env.IVS_SMTP_PORT) || "587");
  const user = trim(process.env.IVS_SMTP_USER);
  const pass = process.env.IVS_SMTP_PASS ?? "";
  const secure = port === 465 || trim(process.env.IVS_SMTP_SECURE) === "1";
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Некорректная настройка SMTP");

  let socket = await openSocket(host, port, secure);
  let next = smtpReader(socket);
  try {
    await smtpCommand(socket, next, null, [220]);
    await smtpCommand(socket, next, "EHLO ivs-site", [250]);
    if (!secure) {
      await smtpCommand(socket, next, "STARTTLS", [220]);
      socket = await upgradeTls(socket, host);
      next = smtpReader(socket);
      await smtpCommand(socket, next, "EHLO ivs-site", [250]);
    }
    if (user) {
      socket.write("AUTH LOGIN\r\n");
      const challenge = await next();
      if (challenge.code === 334) {
        await smtpCommand(socket, next, Buffer.from(user).toString("base64"), [334]);
        await smtpCommand(socket, next, Buffer.from(pass).toString("base64"), [235]);
      } else {
        const token = Buffer.from("\u0000" + user + "\u0000" + pass).toString("base64");
        await smtpCommand(socket, next, "AUTH PLAIN " + token, [235]);
      }
    }
    await smtpCommand(socket, next, "MAIL FROM:<" + from + ">", [250]);
    for (const recipient of recipients) await smtpCommand(socket, next, "RCPT TO:<" + recipient + ">", [250, 251]);
    await smtpCommand(socket, next, "DATA", [354]);
    socket.write(raw.replace(/^\./gm, "..") + "\r\n.\r\n");
    await smtpCommand(socket, next, null, [250]);
    socket.write("QUIT\r\n");
  } finally {
    socket.end();
  }
}

async function sendSendmail(raw: string) {
  const executable = trim(process.env.IVS_SENDMAIL_PATH);
  if (!executable.startsWith("/")) throw new Error("Некорректная настройка почтового транспорта");
  await new Promise<void>((resolve, reject) => {
    const child = spawn(/*turbopackIgnore: true*/ executable, ["-t", "-oi"], { stdio: ["pipe", "ignore", "ignore"] });
    const timer = setTimeout(() => { child.kill(); reject(new Error("Почтовый сервер не ответил")); }, 8000);
    child.once("error", (error) => { clearTimeout(timer); reject(error); });
    child.stdin.on("error", (error) => { clearTimeout(timer); reject(error); });
    child.once("close", (code) => { clearTimeout(timer); code === 0 ? resolve() : reject(new Error("Почтовый сервер отклонил сообщение")); });
    child.stdin.end(raw);
  });
}

export async function sendMail(message: MailMessage) {
  const status = mailStatus();
  const from = mailFrom();
  if (!status.ready || !from) throw new Error("Почта на сервере ещё не настроена");
  const built = buildMessage(from, message);
  if (status.mode === "smtp") await sendSmtp(from, built.recipients, built.raw);
  else await sendSendmail(built.raw);
}
