// app.js — frontend logic with optional image URL
const API = "http://localhost:5000/posts";

window.addEventListener('DOMContentLoaded', () => {
  const postsContainer = document.getElementById("posts");
  const countEl = document.getElementById("count");
  const modal = document.getElementById("modal");
  const openCreate = document.getElementById("openCreate");
  const closeModal = document.getElementById("closeModal");
  const cancelBtn = document.getElementById("cancel");
  const submitBtn = document.getElementById("submitPost");
  const titleIn = document.getElementById("title");
  const contentIn = document.getElementById("content");
  const imageUrlIn = document.getElementById("imageUrl");

  let editId = null;

  const escapeHtml = s => String(s || "")
    .replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");

  function showModal(mode = "create", data = null){
    modal.setAttribute("aria-hidden","false");
    if(mode === "edit" && data){
      document.getElementById("modalTitle").textContent = "Edit Post";
      titleIn.value = data.title || "";
      contentIn.value = data.content || "";
      imageUrlIn.value = data.image || "";
      editId = data._id;
    } else {
      document.getElementById("modalTitle").textContent = "Create Post";
      titleIn.value = "";
      contentIn.value = "";
      imageUrlIn.value = "";
      editId = null;
    }
    titleIn.focus();
  }
  function hideModal(){
    modal.setAttribute("aria-hidden","true");
    editId = null;
  }

  openCreate.addEventListener("click", ()=> showModal("create"));
  closeModal.addEventListener("click", hideModal);
  cancelBtn.addEventListener("click", hideModal);

  async function loadPosts(){
    postsContainer.innerHTML = "<em>Loading...</em>";
    try {
      const res = await fetch(API);
      const posts = await res.json();
      renderPosts(posts);
    } catch (err) {
      postsContainer.innerHTML = `<div style="color:#ef4444">Failed to load posts</div>`;
      console.error(err);
    }
  }

  function renderPosts(posts){
    countEl.textContent = `${posts.length} Post${posts.length !== 1 ? "s" : ""}`;
    if(posts.length === 0){
      postsContainer.innerHTML = `<div style="color:var(--muted)">No posts yet — click "New Post".</div>`;
      return;
    }
    postsContainer.innerHTML = posts.map(p => {
      const short = escapeHtml(p.content).length > 300
        ? escapeHtml(p.content).slice(0,300) + "…"
        : escapeHtml(p.content);
      return `
      <article class="post-card" data-id="${p._id}">
        <div>
          <h3 class="post-title">${escapeHtml(p.title)}</h3>
          ${p.image ? `<img src="${escapeHtml(p.image)}" class="post-image" alt="${escapeHtml(p.title)}">` : ''}
          <p class="post-content">${short}</p>
        </div>
        <div class="post-meta">
          <div>${new Date(p.createdAt).toLocaleString()}</div>
          <div class="post-actions">
            <button class="action-btn edit" data-id="${p._id}">Edit</button>
            <button class="action-btn action-btn-danger delete" data-id="${p._id}">Delete</button>
          </div>
        </div>
      </article>`;
    }).join('');

    // attach handlers
    postsContainer.querySelectorAll(".edit").forEach(btn=>{
      btn.addEventListener("click", async (e)=>{
        const id = e.currentTarget.dataset.id;
        try {
          const r = await fetch(`${API}/${id}`);
          const post = await r.json();
          showModal("edit", post);
        } catch(err){ console.error(err); alert('Failed to load post for edit'); }
      });
    });
    postsContainer.querySelectorAll(".delete").forEach(btn=>{
      btn.addEventListener("click", async (e)=>{
        const id = e.currentTarget.dataset.id;
        if(!confirm("Delete this post?")) return;
        await fetch(`${API}/${id}`, { method: "DELETE" });
        loadPosts();
      });
    });
  }

  submitBtn.addEventListener("click", async ()=>{
    const title = titleIn.value.trim();
    const content = contentIn.value.trim();
    const image = imageUrlIn.value.trim();

    if(!title || !content){ alert("Title and content required"); return; }

    const payload = { title, content };
    if(image) payload.image = image;
    else payload.image = ""; // allow clearing image on update

    try {
      if(editId){
        await fetch(`${API}/${editId}`, {
          method: "PUT",
          headers: {"Content-Type":"application/json"},
          body: JSON.stringify(payload)
        });
      } else {
        await fetch(API, {
          method: "POST",
          headers: {"Content-Type":"application/json"},
          body: JSON.stringify(payload)
        });
      }
      hideModal();
      loadPosts();
    } catch(err){
      console.error(err);
      alert('Failed to save post');
    }
  });

  window.addEventListener("keydown", e => {
    if(e.key === "Escape" && modal.getAttribute("aria-hidden") === "false") hideModal();
  });

  loadPosts();
});
