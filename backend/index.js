const http = require("http");

const PORT = 5000;

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.url === "/" && req.method === "GET") {
    res.writeHead(200);
    res.end(JSON.stringify({ message: "Ish e'lonlari backend serveri ishlayapti!" }));
  } else {
    res.writeHead(404);
    res.end(JSON.stringify({ error: "Sahifa topilmadi" }));
  }
});

server.listen(PORT, () => {
  console.log(Server http://localhost:${PORT} manzilida ishga tushdi);
});