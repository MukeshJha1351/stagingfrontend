async function test() {
  try {
    const res = await fetch('http://localhost:3000/api/projects?company_id=1&api_key=a86c34bf-1ba7-4405-ac5b-aae40810482d');
    const data = await res.json();
    console.log("Projects response:", JSON.stringify(data, null, 2));
  } catch (err) {
    console.error("Local projects fetch error:", err);
  }
}

test();
