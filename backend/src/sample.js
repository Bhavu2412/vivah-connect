const mongoose = require("mongoose");
const User = require("./models/User");
const View = require("./models/ProfileView");
const Interest = require("./models/Interest");
const { Conversation, Message } = require("./models/Message");
const fs = require("node:fs");
const { spawn } = require("node:child_process");
const crypto = require("node:crypto");
const day = 86400000;
const ago = (d) => new Date(Date.now() - d * day);
const rows = [
  [
    "Aarav Patel",
    30,
    "Ahmedabad",
    "Software Engineer",
    "M.Tech",
    "Photography, cricket, travel",
    "I spend my weekends exploring new places and trying to master Gujarati cooking.",
    6,
  ],
  [
    "Ananya Sharma",
    27,
    "Mumbai",
    "Product Designer",
    "B.Des",
    "Sketching, yoga, travel",
    "I design digital products and collect tiny watercolours of the cities I visit.",
    0,
  ],
  [
    "Priya Mehta",
    28,
    "Ahmedabad",
    "Chartered Accountant",
    "CA",
    "Reading, cooking, trekking",
    "I love quiet bookstores, mountain trails and Sunday dinners with my family.",
    1,
  ],
  [
    "Kavya Iyer",
    26,
    "Bengaluru",
    "Software Engineer",
    "B.Tech",
    "Dance, music, cycling",
    "I am a trained Bharatanatyam dancer and an enthusiastic weekend cyclist.",
    2,
  ],
  [
    "Riya Shah",
    29,
    "Pune",
    "Architect",
    "M.Arch",
    "Architecture, coffee, travel",
    "I restore old buildings and love finding new cafés with friends.",
    3,
  ],
  [
    "Ishita Joshi",
    28,
    "Surat",
    "Pediatrician",
    "MD",
    "Poetry, badminton, films",
    "I work with children and write poetry in my free time.",
    4,
  ],
  [
    "Meera Nair",
    30,
    "Bengaluru",
    "Marketing Manager",
    "MBA",
    "Gardening, travel, baking",
    "I grow herbs on my balcony and bake sourdough for friends.",
    5,
  ],
  [
    "Dev Kapoor",
    31,
    "Mumbai",
    "Entrepreneur",
    "MBA",
    "Hiking, reading",
    "I run a small design studio with my brother.",
    7,
  ],
  [
    "Rohan Desai",
    32,
    "Pune",
    "Consultant",
    "M.Com",
    "Running, music",
    "I play guitar and train for half marathons.",
    8,
  ],
];
module.exports = async () => {
  const port = process.env.DEMO_DB_PORT || "27981";
  const dir = fs.mkdtempSync(
    require("node:path").join(require("node:os").tmpdir(), "vivah-"),
  );
  const db = spawn(
    "mongod",
    ["--dbpath", dir, "--port", port, "--bind_ip", "127.0.0.1"],
    { stdio: ["ignore", "pipe", "inherit"] },
  );
  function stop() {
    db.once("exit", () => {
      fs.rmSync(dir, { recursive: true, force: true });
      process.exit();
    });
    db.kill();
  }
  process.on("exit", () => db.kill());
  for (const sig of ["SIGINT", "SIGTERM"]) process.once(sig, stop);
  await new Promise((resolve, reject) => {
    db.once("error", reject);
    db.once("exit", () =>
      reject(Error(`Demo MongoDB exited. Check port ${port}.`)),
    );
    db.stdout.on("data", (s) => {
      if (s.toString().includes("Waiting for connections")) resolve();
    });
  });
  await mongoose.connect(`mongodb://127.0.0.1:${port}/vivah_demo`);
  const users = await User.insertMany(
    rows.map(
      (
        [fullName, age, city, profession, education, hobbies, aboutMe, photo],
        i,
      ) => ({
        fullName,
        city,
        profession,
        education,
        hobbies,
        aboutMe,
        portrait: "sample" + photo,
        email: (i || "demo") + "@example.test",
        password: crypto.randomUUID(),
        role: "user",
        dateOfBirth: new Date(new Date().getUTCFullYear() - age, 0, 1),
        gender: photo < 6 ? "Female" : "Male",
        seeking: photo < 6 ? "Male" : "Female",
        preferredMin: photo < 6 ? 27 : 25,
        preferredMax: photo < 6 ? 35 : 31,
        height: [180, 164, 166, 162, 168, 165, 170, 179, 182][i],
        religion: "Hindu",
        language: [
          "Gujarati",
          "Hindi",
          "Gujarati",
          "Tamil",
          "Gujarati",
          "Hindi",
          "Malayalam",
          "Hindi",
          "Gujarati",
        ][i],
        diet: i % 3 ? "Vegetarian" : "Occasionally non-vegetarian",
        familySummary:
          i % 2
            ? "Close-knit nuclear family. My parents live nearby and I have an older sister."
            : "Joint family with two generations living together. We enjoy celebrating festivals at home.",
        expectations:
          "Looking for a kind, open-minded partner who values family and an independent career.",
        joinedAt: ago(45 - i * 5),
      }),
    ),
  );
  const [me, a, b, c, d, e, f] = users;
  me.favourites = [b.id];
  await me.save();
  const views = [];
  for (let i = 0; i < 60; i++) {
    const count = [34, 24, 30, 15, 22, 12, 18, 9, 15, 20, 7, 16, 11, 10][
      i % 14
    ];
    for (let j = 0; j < count; j++) {
      const viewedAt = new Date(ago(i));
      viewedAt.setUTCHours(0, 0, 0, 0);
      views.push({ viewer: users[1 + (j % 8)].id, viewed: me.id, viewedAt });
    }
  }
  views.at(0).viewedAt = ago(22 / 1440);
  await View.insertMany(views);
  await Interest.insertMany(
    [d, e, f, c].map((p, i) => ({
      sender: p.id,
      receiver: me.id,
      createdAt: ago([0.004, 1.2, 2.3, 4.2][i]),
      status: i > 1 ? "matched" : "pending",
      respondedAt: i > 1 ? ago(i - 1) : undefined,
    })),
  );
  const thread = await Conversation.create({ participants: [me.id, c.id] });
  await Message.create({
    sender: c.id,
    conversation: thread.id,
    text: "Hi Aarav! What’s your favourite place to visit on a weekend?",
    createdAt: ago(0.05),
  });
};
