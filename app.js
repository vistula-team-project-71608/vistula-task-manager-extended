// Task Manager Extended
// Talks directly to the Supabase REST API (PostgREST) with fetch().
// Base URL:  <supabaseUrl>/rest/v1/<table>

const statusMessage   = document.getElementById("status-message");
const categoryList    = document.getElementById("category-list");
const categoryForm    = document.getElementById("category-form");
const categoryName    = document.getElementById("category-name");
const taskForm        = document.getElementById("task-form");
const titleInput      = document.getElementById("task-title");
const descInput       = document.getElementById("task-description");
const taskCategory    = document.getElementById("task-category");
const submitButton    = document.getElementById("task-submit");
const cancelButton    = document.getElementById("cancel-edit");
const formHeading     = document.getElementById("form-heading");
const filterCategory  = document.getElementById("filter-category");
const filterStatus    = document.getElementById("filter-status");
const taskList        = document.getElementById("task-list");

let restUrl;          // e.g. https://xxx.supabase.co/rest/v1
let apiKey;           // public (publishable / anon) key
let categories = [];  // cache of categories
let editingId = null; // id of the task being edited, or null

function showMessage(text, isError = false) {
    statusMessage.textContent = text;
    statusMessage.classList.toggle("error", isError);
}

// ---------- REST helper ----------
async function api(path, options = {}) {
    const response = await fetch(restUrl + path, {
        ...options,
        headers: {
            "apikey": apiKey,
            "Content-Type": "application/json",
            "Prefer": "return=representation",
            ...options.headers
        }
    });

    if (!response.ok) {
        throw new Error("Supabase error " + response.status + ": " + await response.text());
    }
    if (response.status === 204) return null;
    return response.json();
}

// ---------- start ----------
async function initialize() {
    try {
        const config = await (await fetch("config.json")).json();
        restUrl = config.supabaseUrl.replace(/\/$/, "") + "/rest/v1";
        apiKey = config.supabasePublishableKey;

        await loadCategories();
        await loadTasks();
    } catch (error) {
        showMessage(error.message, true);
    }
}

// ---------- categories ----------
async function loadCategories() {
    // GET /categories?select=*
    categories = await api("/categories?select=*&order=id");

    categoryList.replaceChildren();
    categories.forEach(c => {
        const li = document.createElement("li");
        li.textContent = c.name;
        categoryList.appendChild(li);
    });

    fillCategorySelect(taskCategory, false);
    fillCategorySelect(filterCategory, true);
}

function fillCategorySelect(select, withAllOption) {
    const previous = select.value;
    select.replaceChildren();

    if (withAllOption) {
        select.appendChild(new Option("All categories", ""));
    }
    categories.forEach(c => select.appendChild(new Option(c.name, c.id)));

    // keep the previous choice if it still exists
    if ([...select.options].some(o => o.value === previous)) {
        select.value = previous;
    }
}

categoryForm.addEventListener("submit", async event => {
    event.preventDefault();
    const name = categoryName.value.trim();
    if (!name) return;

    try {
        // POST /categories
        await api("/categories", {
            method: "POST",
            body: JSON.stringify({ name })
        });
        categoryName.value = "";
        await loadCategories();
        showMessage("Category \"" + name + "\" created.");
    } catch (error) {
        showMessage(error.message, true);
    }
});

// ---------- tasks ----------
function buildTaskQuery() {
    // GET /tasks?select=*,categories(name)  -> task + category name (uses the foreign key)
    let query = "/tasks?select=*,categories(name)&order=id";

    if (filterCategory.value) {
        query += "&category_id=eq." + filterCategory.value;   // ?category_id=eq.1
    }
    if (filterStatus.value) {
        query += "&completed=eq." + filterStatus.value;       // ?completed=eq.false
    }
    return query;
}

let loadCounter = 0; // protects against an older response overwriting a newer one

async function loadTasks() {
    const thisLoad = ++loadCounter;
    try {
        const tasks = await api(buildTaskQuery());
        if (thisLoad !== loadCounter) return; // a newer request was started meanwhile
        taskList.replaceChildren();

        if (tasks.length === 0) {
            const li = document.createElement("li");
            li.className = "muted";
            li.textContent = "No tasks found.";
            taskList.appendChild(li);
            return;
        }
        tasks.forEach(renderTask);
    } catch (error) {
        showMessage(error.message, true);
    }
}

function renderTask(task) {
    const li = document.createElement("li");
    li.className = "task" + (task.completed ? " done" : "");

    // checkbox = mark completed / incomplete
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.title = "Mark as completed";
    checkbox.addEventListener("change", () => updateTask(task.id, { completed: checkbox.checked }));

    const body = document.createElement("div");
    body.className = "body";

    const title = document.createElement("div");
    title.className = "title";
    title.textContent = task.title;

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = task.categories ? task.categories.name : "No category";
    title.appendChild(badge);
    body.appendChild(title);

    if (task.description) {
        const desc = document.createElement("div");
        desc.className = "description";
        desc.textContent = task.description;
        body.appendChild(desc);
    }

    const actions = document.createElement("div");
    actions.className = "actions";

    const editButton = document.createElement("button");
    editButton.className = "small secondary";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => startEdit(task));

    const deleteButton = document.createElement("button");
    deleteButton.className = "small danger";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    actions.append(editButton, deleteButton);
    li.append(checkbox, body, actions);
    taskList.appendChild(li);
}

// PATCH /tasks?id=eq.1
async function updateTask(id, changes) {
    try {
        await api("/tasks?id=eq." + id, {
            method: "PATCH",
            body: JSON.stringify(changes)
        });
        await loadTasks();
    } catch (error) {
        showMessage(error.message, true);
    }
}

// DELETE /tasks?id=eq.1
async function deleteTask(id) {
    if (!confirm("Delete this task?")) return;
    try {
        await api("/tasks?id=eq." + id, { method: "DELETE" });
        if (editingId === id) resetForm();
        showMessage("Task deleted.");
        await loadTasks();
    } catch (error) {
        showMessage(error.message, true);
    }
}

function startEdit(task) {
    editingId = task.id;
    titleInput.value = task.title;
    descInput.value = task.description || "";
    taskCategory.value = task.category_id;
    formHeading.textContent = "Edit task #" + task.id;
    submitButton.textContent = "Save changes";
    cancelButton.hidden = false;
    titleInput.focus();
}

function resetForm() {
    editingId = null;
    taskForm.reset();
    formHeading.textContent = "Add task";
    submitButton.textContent = "Add task";
    cancelButton.hidden = true;
}

cancelButton.addEventListener("click", resetForm);

taskForm.addEventListener("submit", async event => {
    event.preventDefault();

    const data = {
        title: titleInput.value.trim(),
        description: descInput.value.trim() || null,
        category_id: Number(taskCategory.value)
    };
    if (!data.title || !data.category_id) {
        showMessage("Title and category are required.", true);
        return;
    }

    try {
        if (editingId === null) {
            // POST /tasks
            await api("/tasks", { method: "POST", body: JSON.stringify(data) });
            showMessage("Task created.");
        } else {
            // PATCH /tasks?id=eq.X  (title, description and category)
            await api("/tasks?id=eq." + editingId, { method: "PATCH", body: JSON.stringify(data) });
            showMessage("Task updated.");
        }
        resetForm();
        await loadTasks();
    } catch (error) {
        showMessage(error.message, true);
    }
});

filterCategory.addEventListener("change", loadTasks);
filterStatus.addEventListener("change", loadTasks);

initialize();
