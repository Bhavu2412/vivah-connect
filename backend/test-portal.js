// Run against an isolated demo. Never create test members on a live portal.
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const base = "http://127.0.0.1:" + (process.env.PORT || 5050);
async function request(path, token, body, status = 200, method) {
  const response = await fetch(base + path, {
    method: method || (body ? "POST" : "GET"),
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.text();
  assert.equal(response.status, status, path + " " + response.status);
  return status === 200 ? JSON.parse(data) : null;
}
async function test() {
  assert.equal((await request("/mode")).demo, true);
  const create = (name, gender) =>
    request("/session/register", null, {
      fullName: name,
      gender,
      email: randomUUID() + "@example.test",
      password: randomUUID(),
      dateOfBirth: "1995-02-01",
      city: "Mumbai",
      profession: "Engineer",
    });
  const a = (await create("Test A", "Male")).token;
  const b = (await create("Test B", "Female")).token;
  const home = (t) => request("/api/home", t);
  const { me: first } = await home(a);
  const { me: second } = await home(b);
  const act = (token, id, action, status = 200) =>
    request(
      "/api/member/" + id + "/" + action,
      token,
      { text: "Hello" },
      status,
    );
  await request("/api/performance", a, null, 403);
  const gallery = Array.from(
    { length: 5 },
    (_, i) =>
      "data:image/jpeg;base64," + Buffer.from("fixture" + i).toString("base64"),
  );
  await request(
    "/api/me",
    a,
    {
      ...first,
      dateOfBirth: first.dateOfBirth.slice(0, 10),
      gallery: [...gallery, gallery[0]],
    },
    400,
    "PUT",
  );
  await request(
    "/api/me",
    a,
    { ...first, dateOfBirth: first.dateOfBirth.slice(0, 10), gallery },
    200,
    "PUT",
  );
  assert.deepEqual(
    (await request("/api/gallery/" + first.id, b)).images,
    gallery,
  );
  assert.equal(
    (await request("/api/member/" + first.id + "/photo", b)).photo,
    gallery[0],
  );
  assert.ok(!JSON.stringify(await home(b)).includes(gallery[1]));
  await act(b, first.id, "view");
  await act(b, first.id, "view");
  assert.equal((await home(a)).viewTotals[0].count, 1);
  await act(a, second.id, "save");
  assert.deepEqual((await home(a)).me.saved, [second.id]);
  await act(a, second.id, "send");
  await act(a, second.id, "accept", 409);
  await act(a, second.id, "write", 403);
  await act(b, first.id, "accept");
  await act(a, second.id, "write");
  assert.equal((await home(b)).unread, 1);
  assert.equal((await act(b, first.id, "chat"))[0].text, "Hello");
  await act(b, first.id, "block");
  await request("/api/gallery/" + first.id, b, null, 404);
  await request("/api/gallery/" + second.id, a, null, 404);
  await act(a, second.id, "write", 404);
  assert.ok(!(await home(a)).people.some((p) => p.id === second.id));
  console.log("Member journey passed");
}
test().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
