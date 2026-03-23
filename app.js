const STORAGE_KEYS = {
  products: "lm_products",
  customers: "lm_customers",
  sales: "lm_sales",
};

const state = {
  products: [],
  customers: [],
  sales: [],
};

const $ = (selector) => document.querySelector(selector);

const money = (value) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const uid = () => Math.random().toString(36).slice(2, 10);

function loadData() {
  state.products = readStorage(STORAGE_KEYS.products);
  state.customers = readStorage(STORAGE_KEYS.customers);
  state.sales = readStorage(STORAGE_KEYS.sales);
}

function readStorage(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    return [];
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(state.products));
  localStorage.setItem(STORAGE_KEYS.customers, JSON.stringify(state.customers));
  localStorage.setItem(STORAGE_KEYS.sales, JSON.stringify(state.sales));
}

function renderAll() {
  renderStats();
  renderProducts();
  renderCustomers();
  renderSales();
  renderRecentSales();
  renderSaleSelectors();
}

function renderStats() {
  const stockTotal = state.products.reduce((acc, product) => acc + Number(product.stock || 0), 0);
  const salesTotal = state.sales.reduce((acc, sale) => acc + Number(sale.total || 0), 0);

  $("#statProducts").textContent = state.products.length;
  $("#statCustomers").textContent = state.customers.length;
  $("#statStock").textContent = stockTotal;
  $("#statSales").textContent = money(salesTotal);
}

function renderProducts() {
  const list = $("#productsList");
  const search = $("#productSearch").value.trim().toLowerCase();

  let products = [...state.products];

  if (search) {
    products = products.filter((product) => {
      return (
        product.name.toLowerCase().includes(search) ||
        (product.code || "").toLowerCase().includes(search)
      );
    });
  }

  if (!products.length) {
    list.innerHTML = `<div class="empty">No hay artículos cargados.</div>`;
    return;
  }

  list.innerHTML = products
    .map((product) => {
      const stockClass = Number(product.stock) <= 3 ? "low" : "ok";
      const stockText = Number(product.stock) <= 3 ? "Stock bajo" : "Stock ok";

      return `
        <article class="item-card">
          <div class="item-head">
            <div>
              <h3 class="item-title">${escapeHtml(product.name)}</h3>
              <p class="item-sub">${escapeHtml(product.code || "Sin código")}</p>
            </div>
            <span class="badge ${stockClass}">${stockText}</span>
          </div>

          <div class="item-grid">
            <div class="mini-box">
              <span>Stock</span>
              <strong>${product.stock}</strong>
            </div>
            <div class="mini-box">
              <span>Precio</span>
              <strong>${money(product.price)}</strong>
            </div>
          </div>

          <div class="item-actions">
            <button class="action-btn" onclick="editProduct('${product.id}')">Editar</button>
            <button class="action-btn delete" onclick="deleteProduct('${product.id}')">Eliminar</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderCustomers() {
  const list = $("#customersList");
  const search = $("#customerSearch").value.trim().toLowerCase();

  let customers = [...state.customers];

  if (search) {
    customers = customers.filter((customer) => {
      return (
        customer.name.toLowerCase().includes(search) ||
        (customer.phone || "").toLowerCase().includes(search)
      );
    });
  }

  if (!customers.length) {
    list.innerHTML = `<div class="empty">No hay clientes cargados.</div>`;
    return;
  }

  list.innerHTML = customers
    .map((customer) => {
      const purchases = state.sales.filter((sale) => sale.customerId === customer.id);
      const totalSpent = purchases.reduce((acc, sale) => acc + Number(sale.total || 0), 0);
      const lastPayment = purchases.length ? purchases[0].paymentMethod : "Sin compras";

      return `
        <article class="item-card">
          <div class="item-head">
            <div>
              <h3 class="item-title">${escapeHtml(customer.name)}</h3>
              <p class="item-sub">${escapeHtml(customer.phone || "Sin teléfono")}</p>
            </div>
          </div>

          <div class="item-grid">
            <div class="mini-box">
              <span>Compras</span>
              <strong>${purchases.length}</strong>
            </div>
            <div class="mini-box">
              <span>Último pago</span>
              <strong style="font-size:14px">${escapeHtml(lastPayment)}</strong>
            </div>
          </div>

          <div class="mini-box" style="margin-bottom: 12px">
            <span>Total comprado</span>
            <strong>${money(totalSpent)}</strong>
          </div>

          <div class="item-actions">
            <button class="action-btn" onclick="editCustomer('${customer.id}')">Editar</button>
            <button class="action-btn delete" onclick="deleteCustomer('${customer.id}')">Eliminar</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderSales() {
  const list = $("#salesList");

  if (!state.sales.length) {
    list.innerHTML = `<div class="empty">Todavía no hay ventas registradas.</div>`;
    return;
  }

  list.innerHTML = state.sales
    .map((sale) => {
      return `
        <article class="item-card">
          <div class="item-head">
            <div>
              <h3 class="item-title">${escapeHtml(sale.customerName)}</h3>
              <p class="item-sub">${escapeHtml(sale.productName)} × ${sale.quantity}</p>
            </div>
            <button class="action-btn delete" style="flex:0" onclick="deleteSale('${sale.id}')">Eliminar</button>
          </div>

          <div class="sale-line">
            <span>Método de pago</span>
            <strong>${escapeHtml(sale.paymentMethod)}</strong>
          </div>
          <div class="sale-line">
            <span>Total</span>
            <strong>${money(sale.total)}</strong>
          </div>
          <div class="sale-line">
            <span>Fecha</span>
            <strong>${formatDate(sale.createdAt)}</strong>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderRecentSales() {
  const box = $("#recentSales");

  if (!state.sales.length) {
    box.innerHTML = `<div class="empty">Todavía no registraste ventas.</div>`;
    return;
  }

  const recent = state.sales.slice(0, 4);

  box.innerHTML = recent
    .map(
      (sale) => `
      <article class="item-card">
        <div class="item-head">
          <div>
            <h3 class="item-title">${escapeHtml(sale.customerName)}</h3>
            <p class="item-sub">${escapeHtml(sale.productName)} × ${sale.quantity}</p>
          </div>
          <span class="badge">${money(sale.total)}</span>
        </div>
      </article>
    `
    )
    .join("");
}

function renderSaleSelectors() {
  const customerSelect = $("#saleCustomer");
  const productSelect = $("#saleProduct");

  customerSelect.innerHTML =
    `<option value="">Seleccionar cliente</option>` +
    state.customers
      .map(
        (customer) =>
          `<option value="${customer.id}">${escapeHtml(customer.name)}</option>`
      )
      .join("");

  productSelect.innerHTML =
    `<option value="">Seleccionar artículo</option>` +
    state.products
      .map(
        (product) =>
          `<option value="${product.id}">${escapeHtml(product.name)} - stock: ${product.stock}</option>`
      )
      .join("");
}

function addProduct(event) {
  event.preventDefault();

  const name = $("#productName").value.trim();
  const code = $("#productCode").value.trim();
  const stock = Number($("#productStock").value);
  const price = Number($("#productPrice").value);

  if (!name) return;
  if (stock < 0 || price < 0) {
    alert("Stock y precio no pueden ser negativos.");
    return;
  }

  state.products.unshift({
    id: uid(),
    name,
    code,
    stock,
    price,
    createdAt: new Date().toISOString(),
  });

  saveData();
  renderAll();
  event.target.reset();
}

function addCustomer(event) {
  event.preventDefault();

  const name = $("#customerName").value.trim();
  const phone = $("#customerPhone").value.trim();

  if (!name) return;

  state.customers.unshift({
    id: uid(),
    name,
    phone,
    createdAt: new Date().toISOString(),
  });

  saveData();
  renderAll();
  event.target.reset();
}

function addSale(event) {
  event.preventDefault();

  const customerId = $("#saleCustomer").value;
  const productId = $("#saleProduct").value;
  const quantity = Number($("#saleQuantity").value);
  const paymentMethod = $("#salePayment").value;

  const customer = state.customers.find((item) => item.id === customerId);
  const product = state.products.find((item) => item.id === productId);

  if (!customer || !product) {
    alert("Seleccioná un cliente y un artículo.");
    return;
  }

  if (!quantity || quantity <= 0) {
    alert("La cantidad debe ser mayor a 0.");
    return;
  }

  if (quantity > Number(product.stock)) {
    alert("No hay stock suficiente para esta venta.");
    return;
  }

  product.stock = Number(product.stock) - quantity;

  state.sales.unshift({
    id: uid(),
    customerId: customer.id,
    customerName: customer.name,
    productId: product.id,
    productName: product.name,
    quantity,
    paymentMethod,
    unitPrice: Number(product.price),
    total: Number(product.price) * quantity,
    createdAt: new Date().toISOString(),
  });

  saveData();
  renderAll();
  event.target.reset();
  $("#saleQuantity").value = 1;
}

function deleteProduct(id) {
  const ok = confirm("¿Eliminar este artículo?");
  if (!ok) return;

  const hasSales = state.sales.some((sale) => sale.productId === id);
  if (hasSales) {
    alert("No podés eliminar un artículo que ya tiene ventas registradas.");
    return;
  }

  state.products = state.products.filter((product) => product.id !== id);
  saveData();
  renderAll();
}

function deleteCustomer(id) {
  const ok = confirm("¿Eliminar este cliente?");
  if (!ok) return;

  const hasSales = state.sales.some((sale) => sale.customerId === id);
  if (hasSales) {
    alert("No podés eliminar un cliente que ya tiene compras registradas.");
    return;
  }

  state.customers = state.customers.filter((customer) => customer.id !== id);
  saveData();
  renderAll();
}

function deleteSale(id) {
  const ok = confirm("¿Eliminar esta venta?");
  if (!ok) return;

  const sale = state.sales.find((item) => item.id === id);
  if (!sale) return;

  const product = state.products.find((item) => item.id === sale.productId);
  if (product) {
    product.stock = Number(product.stock) + Number(sale.quantity);
  }

  state.sales = state.sales.filter((item) => item.id !== id);

  saveData();
  renderAll();
}

function editProduct(id) {
  const product = state.products.find((item) => item.id === id);
  if (!product) return;

  const name = prompt("Nombre del artículo:", product.name);
  if (name === null) return;

  const code = prompt("Código del artículo:", product.code || "");
  if (code === null) return;

  const stock = prompt("Stock:", product.stock);
  if (stock === null) return;

  const price = prompt("Precio:", product.price);
  if (price === null) return;

  if (!name.trim()) {
    alert("El nombre es obligatorio.");
    return;
  }

  if (Number(stock) < 0 || Number(price) < 0) {
    alert("Stock y precio no pueden ser negativos.");
    return;
  }

  product.name = name.trim();
  product.code = code.trim();
  product.stock = Number(stock);
  product.price = Number(price);

  saveData();
  renderAll();
}

function editCustomer(id) {
  const customer = state.customers.find((item) => item.id === id);
  if (!customer) return;

  const name = prompt("Nombre del cliente:", customer.name);
  if (name === null) return;

  const phone = prompt("Teléfono del cliente:", customer.phone || "");
  if (phone === null) return;

  if (!name.trim()) {
    alert("El nombre es obligatorio.");
    return;
  }

  customer.name = name.trim();
  customer.phone = phone.trim();

  state.sales = state.sales.map((sale) =>
    sale.customerId === customer.id
      ? { ...sale, customerName: customer.name }
      : sale
  );

  saveData();
  renderAll();
}

function exportJson() {
  const data = {
    products: state.products,
    customers: state.customers,
    sales: state.sales,
    exportedAt: new Date().toISOString(),
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "lm-backup.json";
  a.click();
  URL.revokeObjectURL(url);
}

function formatDate(iso) {
  return new Date(iso).toLocaleString("es-AR");
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (char) => {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return map[char];
  });
}

function setupNavigation() {
  const navButtons = document.querySelectorAll(".nav-btn");
  const views = document.querySelectorAll(".view");

  navButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.dataset.view;

      navButtons.forEach((btn) => btn.classList.remove("active"));
      views.forEach((view) => view.classList.remove("active"));

      button.classList.add("active");
      document.getElementById(target).classList.add("active");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

function setupEvents() {
  $("#productForm").addEventListener("submit", addProduct);
  $("#customerForm").addEventListener("submit", addCustomer);
  $("#saleForm").addEventListener("submit", addSale);

  $("#productSearch").addEventListener("input", renderProducts);
  $("#customerSearch").addEventListener("input", renderCustomers);

  $("#exportBtn").addEventListener("click", exportJson);
}

function init() {
  loadData();
  setupNavigation();
  setupEvents();
  renderAll();
}

init();

window.deleteProduct = deleteProduct;
window.deleteCustomer = deleteCustomer;
window.deleteSale = deleteSale;
window.editProduct = editProduct;
window.editCustomer = editCustomer;