const ingredientForm = document.getElementById("ingredient-form");
const ingredientList = document.getElementById("ingredient-list");
const feedback = document.getElementById("form-feedback");
const totalCostText = document.getElementById("total-cost");
const sellingPriceText = document.getElementById("selling-price");
const resultMessage = document.getElementById("result-message");
const clearFormButton = document.getElementById("clear-form");
const resetAllButton = document.getElementById("reset-all");
const downloadPdfButton = document.getElementById("download-pdf");
const ingredientNameInput = document.getElementById("ingredient-name");
const totalAmountInput = document.getElementById("total-amount");
const totalAmountLabel = document.getElementById("total-amount-label");
const usedAmountInput = document.getElementById("used-amount");
const usedAmountLabel = document.getElementById("used-amount-label");

const ingredients = [];
let pdfLogoPromise;

const INGREDIENT_TYPE_CONFIG = {
  dry: {
    totalLabel: "Total Weight (Grams)",
    totalPlaceholder: "1000",
    usedLabel: "Amount Used (Grams)",
    usedPlaceholder: "300",
    unitSymbol: "g",
  },
  wet: {
    totalLabel: "Total Volume (Milliliters)",
    totalPlaceholder: "500",
    usedLabel: "Amount Used (Milliliters)",
    usedPlaceholder: "125",
    unitSymbol: "ml",
  },
  piece: {
    totalLabel: "Total Quantity (Pieces)",
    totalPlaceholder: "12",
    usedLabel: "Amount Used (Pieces)",
    usedPlaceholder: "3",
    unitSymbol: "pc",
  },
};

function formatPesos(value) {
  // Use the peso sign to match the UI requirement.
  return `₱${value.toFixed(2)}`;
}

function formatAmount(value) {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 2,
  }).format(value);
}

function setFeedback(message, type) {
  feedback.textContent = message;
  feedback.className = `feedback ${type}`;
}

function clearFeedback() {
  feedback.textContent = "";
  feedback.className = "feedback";
}

function getPositiveNumber(input, label) {
  const value = Number.parseFloat(input.value);

  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be a positive number.`);
  }

  return value;
}

function getIngredientTypeConfig(type) {
  return INGREDIENT_TYPE_CONFIG[type] || INGREDIENT_TYPE_CONFIG.dry;
}

function getSelectedIngredientType() {
  return ingredientForm.elements.ingredientType.value || "dry";
}

function syncMeasurementFields() {
  const config = getIngredientTypeConfig(getSelectedIngredientType());

  totalAmountLabel.textContent = config.totalLabel;
  totalAmountInput.placeholder = config.totalPlaceholder;
  usedAmountLabel.textContent = config.usedLabel;
  usedAmountInput.placeholder = config.usedPlaceholder;
}

function formatUnitPrice(ingredient, formatter = formatPesos) {
  const config = getIngredientTypeConfig(ingredient.type);
  return `${formatter(ingredient.pricePerUnit)} / ${config.unitSymbol}`;
}

function formatUsedAmount(ingredient) {
  const config = getIngredientTypeConfig(ingredient.type);
  return `${formatAmount(ingredient.usedAmount)} ${config.unitSymbol}`;
}

function focusNameInput({ preventScroll = false } = {}) {
  if (typeof ingredientNameInput.focus !== "function") {
    return;
  }

  if (preventScroll) {
    try {
      ingredientNameInput.focus({ preventScroll: true });
      return;
    } catch {
      // Fall back to the standard focus behavior for older browsers.
    }
  }

  ingredientNameInput.focus();
}

function resetIngredientForm({ preserveType = false, preventScroll = false } = {}) {
  const selectedType = getSelectedIngredientType();
  ingredientForm.reset();

  if (preserveType) {
    const typeInput = ingredientForm.querySelector(
      `input[name="ingredientType"][value="${selectedType}"]`
    );

    if (typeInput) {
      typeInput.checked = true;
    }
  }

  syncMeasurementFields();
  clearFeedback();
  focusNameInput({ preventScroll });
}

function pulseTotals() {
  [totalCostText, sellingPriceText].forEach((el) => {
    el.classList.remove("totals-updated");
    void el.offsetWidth;
    el.classList.add("totals-updated");
    el.addEventListener(
      "animationend",
      () => el.classList.remove("totals-updated"),
      { once: true }
    );
  });
}

function updateDownloadPdfButton() {
  if (!downloadPdfButton) {
    return;
  }
  const hasRows = ingredients.length > 0;
  downloadPdfButton.disabled = !hasRows;
  downloadPdfButton.setAttribute("aria-disabled", String(!hasRows));
}

function formatPesosForPdf(value) {
  // jsPDF's built-in fonts don't reliably support the peso sign,
  // so use a plain-text PHP prefix for correct display in the PDF.
  return `PHP ${value.toFixed(2)}`;
}

function loadPdfLogo() {
  if (pdfLogoPromise) {
    return pdfLogoPromise;
  }

  pdfLogoPromise = new Promise((resolve) => {
    const logo = new Image();
    logo.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = logo.naturalWidth;
        canvas.height = logo.naturalHeight;
        const context = canvas.getContext("2d");

        if (!context) {
          resolve(null);
          return;
        }

        context.drawImage(logo, 0, 0);
        resolve(canvas.toDataURL("image/png"));
      } catch {
        resolve(null);
      }
    };
    logo.onerror = () => resolve(null);
    logo.src = "watermark-logo.png";
  });

  return pdfLogoPromise;
}

async function downloadIngredientSummaryPdf() {
  if (ingredients.length === 0) {
    return;
  }

  const jspdfNs = window.jspdf;
  if (!jspdfNs || typeof jspdfNs.jsPDF !== "function") {
    setFeedback(
      "Could not create PDF. The PDF library did not load. Check your connection and refresh the page.",
      "error"
    );
    return;
  }

  const { jsPDF } = jspdfNs;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const logoDataUrl = await loadPdfLogo();

  const totalCost = ingredients.reduce(
    (sum, ingredient) => sum + ingredient.ingredientCost,
    0
  );
  const sellingPrice = totalCost * 1.1;

  const generated = new Date();
  const dateLine = generated.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });

  doc.setFontSize(16);
  doc.text("Cookie Price Calculator", 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(80, 80, 80);
  doc.text(`Ingredient summary · ${dateLine}`, 14, 25);
  doc.setTextColor(0, 0, 0);

  const tableBody = ingredients.map((ingredient) => [
    ingredient.name,
    formatUnitPrice(ingredient, formatPesosForPdf),
    formatUsedAmount(ingredient),
    formatPesosForPdf(ingredient.ingredientCost),
  ]);

  doc.autoTable({
    startY: 30,
    head: [["Ingredient", "Price / unit", "Used", "Ingredient cost"]],
    body: tableBody,
    styles: { fontSize: 9, cellPadding: 2 },
    headStyles: { fillColor: [247, 233, 209], textColor: [60, 47, 47] },
    alternateRowStyles: { fillColor: [255, 253, 248] },
  });

  const tableEnd =
    doc.lastAutoTable && typeof doc.lastAutoTable.finalY === "number"
      ? doc.lastAutoTable.finalY
      : 40;
  const pageHeight = doc.internal.pageSize.getHeight();
  let contentY = tableEnd + 10;

  if (contentY > pageHeight - 24) {
    doc.addPage();
    contentY = 20;
  }

  doc.setFontSize(11);
  doc.text(
    `Total recipe cost: ${formatPesosForPdf(totalCost)}`,
    14,
    contentY
  );
  doc.text(
    `Recommended selling price (10% markup): ${formatPesosForPdf(
      sellingPrice
    )}`,
    14,
    contentY + 7
  );

  const footerY = pageHeight - 10;
  doc.setDrawColor(200, 215, 214);
  doc.line(14, footerY - 6, 196, footerY - 6);

  if (logoDataUrl) {
    doc.addImage(logoDataUrl, "PNG", 74, footerY - 4.5, 8, 8);
  }

  doc.setFontSize(9);
  doc.setTextColor(120, 132, 136);
  doc.text("Powered by tutel system", 86, footerY);
  doc.setTextColor(0, 0, 0);

  const safeDate = generated.toISOString().slice(0, 10);
  doc.save(`ingredient-summary-${safeDate}.pdf`);
}

function flashResultMessage() {
  resultMessage.classList.remove("highlight");
  void resultMessage.offsetWidth;
  resultMessage.classList.add("highlight");
  resultMessage.addEventListener(
    "animationend",
    () => resultMessage.classList.remove("highlight"),
    { once: true }
  );
}

function renderIngredients() {
  if (ingredients.length === 0) {
    ingredientList.innerHTML = `
      <tr class="empty-row">
        <td colspan="4" class="empty-state">No ingredients added yet.</td>
      </tr>
    `;
    totalCostText.textContent = "Total recipe cost: ₱0.00";
    sellingPriceText.textContent = "Recommended selling price: ₱0.00";
    resultMessage.textContent =
      "Add at least one ingredient to calculate your recipe price.";
    updateDownloadPdfButton();
    return;
  }

  ingredientList.innerHTML = ingredients
    .map(
      (ingredient) => `
        <tr>
          <td>${ingredient.name}</td>
          <td>${formatUnitPrice(ingredient)}</td>
          <td>${formatUsedAmount(ingredient)}</td>
          <td>${formatPesos(ingredient.ingredientCost)}</td>
        </tr>
      `
    )
    .join("");

  requestAnimationFrame(() => {
    const rows = ingredientList.querySelectorAll("tr");
    const last = rows[rows.length - 1];
    if (last) {
      last.classList.add("row-enter");
    }
  });

  const totalCost = ingredients.reduce(
    (sum, ingredient) => sum + ingredient.ingredientCost,
    0
  );
  const sellingPrice = totalCost * 1.1;

  totalCostText.textContent = `Total recipe cost: ${formatPesos(totalCost)}`;
  sellingPriceText.textContent = `Recommended selling price: ${formatPesos(
    sellingPrice
  )}`;
  resultMessage.textContent = `Your recipe costs ${formatPesos(
    totalCost
  )} to make. You should sell it for ${formatPesos(
    sellingPrice
  )} to make a profit!`;

  pulseTotals();
  flashResultMessage();
  updateDownloadPdfButton();
}

ingredientForm.addEventListener("submit", (event) => {
  event.preventDefault();

  try {
    const formData = new FormData(ingredientForm);
    const name = String(formData.get("ingredientName") || "").trim();
    const ingredientType = String(formData.get("ingredientType") || "dry");
    const typeConfig = getIngredientTypeConfig(ingredientType);

    if (!name) {
      throw new Error("Ingredient name is required.");
    }

    const totalAmount = getPositiveNumber(
      ingredientForm.elements.totalAmount,
      typeConfig.totalLabel
    );
    const totalPrice = getPositiveNumber(
      ingredientForm.elements.totalPrice,
      "Total Price (Pesos)"
    );
    const usedAmount = getPositiveNumber(
      ingredientForm.elements.usedAmount,
      typeConfig.usedLabel
    );

    if (usedAmount > totalAmount) {
      throw new Error(
        `${typeConfig.usedLabel} cannot be greater than ${typeConfig.totalLabel}.`
      );
    }

    const pricePerUnit = totalPrice / totalAmount;
    const ingredientCost = pricePerUnit * usedAmount;

    ingredients.push({
      name,
      type: ingredientType,
      totalAmount,
      totalPrice,
      usedAmount,
      pricePerUnit,
      ingredientCost,
    });

    resetIngredientForm({ preserveType: true, preventScroll: true });
    setFeedback(`${name} added successfully.`, "success");
    renderIngredients();
  } catch (error) {
    setFeedback(error.message, "error");
  }
});

ingredientForm.addEventListener("change", (event) => {
  if (event.target.name === "ingredientType") {
    syncMeasurementFields();
  }
});

clearFormButton.addEventListener("click", () => {
  resetIngredientForm({ preserveType: true, preventScroll: true });
});

resetAllButton.addEventListener("click", () => {
  ingredients.length = 0;
  resetIngredientForm();
  renderIngredients();
});

if (downloadPdfButton) {
  downloadPdfButton.addEventListener("click", async () => {
    try {
      await downloadIngredientSummaryPdf();
    } catch {
      setFeedback(
        "Something went wrong while creating the PDF. Please try again.",
        "error"
      );
    }
  });
}

syncMeasurementFields();
renderIngredients();
