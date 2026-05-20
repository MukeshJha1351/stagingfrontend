async function test() {
  try {
    const res = await fetch('http://localhost:3000/api/auth?user_id=5');
    const data = await res.json();
    console.log("Auth response:", data);
  } catch (err) {
    console.error("Local auth fetch error:", err);
  }
}

test();
