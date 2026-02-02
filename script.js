document.addEventListener('DOMContentLoaded', () => {
    // Initialize Defaults
    const today = new Date().toISOString().split('T')[0];
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);

    document.getElementById('issueDate').value = today;
    document.getElementById('validData').value = nextYear.toISOString().split('T')[0];

    // Load from LocalStorage if available
    loadData();

    // Initial Render
    if (document.getElementById('items-container').children.length === 0) {
        addItem('Security Services', 1, 13800);
        addItem('PF&ESI', 1, 1200);
    }

    // Attach Event Listeners to static inputs
    const inputs = ['quoteNo', 'issueDate', 'validData', 'receiverName', 'receiverAddress'];
    inputs.forEach(id => {
        document.getElementById(id).addEventListener('input', updatePreview);
    });

    updatePreview();
});

function addItem(desc = '', qty = 1, price = 0) {
    const container = document.getElementById('items-container');
    const id = Date.now();

    const div = document.createElement('div');
    div.className = 'item-row';
    div.dataset.id = id;
    div.innerHTML = `
        <input type="text" class="i-desc" placeholder="Description" value="${desc}" oninput="updatePreview()">
        <input type="number" class="i-qty" placeholder="Qty" value="${qty}" min="1" oninput="updatePreview()">
        <input type="number" class="i-price" placeholder="Price" value="${price}" min="0" oninput="updatePreview()">
        <button class="btn-remove" onclick="removeItem(${id})">×</button>
    `;
    container.appendChild(div);
    updatePreview();
}

function removeItem(id) {
    const row = document.querySelector(`.item-row[data-id="${id}"]`);
    if (row) {
        row.remove();
        updatePreview();
    }
}

function updatePreview() {
    // 1. Sync Static Fields
    setText('disp_quoteNo', getValue('quoteNo'));
    setText('disp_issueDate', formatDate(getValue('issueDate')));
    setText('disp_validData', formatDate(getValue('validData')));
    setText('disp_receiverName', getValue('receiverName') || 'Receiver Name');

    // Address handling (newlines)
    const addr = getValue('receiverAddress');
    document.getElementById('disp_receiverAddress').innerHTML = addr ? addr.replace(/\n/g, '<br>') : '{Address Line 1, Address Line 2}';

    // 2. Render Table & Calculate Types
    const rows = document.querySelectorAll('.item-row');
    const tbody = document.getElementById('disp_itemsBody');
    tbody.innerHTML = '';

    let subTotal = 0;

    rows.forEach(row => {
        const desc = row.querySelector('.i-desc').value;
        const qty = parseFloat(row.querySelector('.i-qty').value) || 0;
        const price = parseFloat(row.querySelector('.i-price').value) || 0;
        const rowTotal = qty * price;

        subTotal += rowTotal;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="col-desc">${desc}</td>
            <td class="col-qty">${qty}</td>
            <td class="col-price">${formatCurrency(price)}</td>
            <td class="col-total">${formatCurrency(rowTotal)}</td>
        `;
        tbody.appendChild(tr);
    });

    // 3. Update Totals
    // Note: User prompt implies Subtotal and Total might be same or tax added?
    // Image 2 shows "Subtotal: Rs 15,000" and "Total: Rs 15,000".
    // I will keep them same for now unless user asks for Tax.

    setText('disp_subtotal', formatCurrency(subTotal));
    setText('disp_total', formatCurrency(subTotal));

    // Save to LocalStorage
    saveData();
}

// Helpers
function getValue(id) {
    return document.getElementById(id).value;
}

function setText(id, text) {
    document.getElementById(id).innerText = text;
}

function formatCurrency(num) {
    return 'Rs ' + num.toLocaleString('en-IN');
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    return `${parts[2]}/${parts[1]}/${parts[0]}`; // DD/MM/YYYY
}

function saveData() {
    const data = {
        quoteNo: getValue('quoteNo'),
        receiverName: getValue('receiverName'),
        receiverAddress: getValue('receiverAddress')
    };
    localStorage.setItem('dm_quote_data', JSON.stringify(data));
}

function loadData() {
    const saved = localStorage.getItem('dm_quote_data');
    if (saved) {
        const data = JSON.parse(saved);
        if (data.quoteNo) document.getElementById('quoteNo').value = data.quoteNo;
        // Don't auto-fill receiver always? Maybe user wants it cleared.
        // But user said "match solution", persistence is usually good.
        // Let's NOT fill receiver by default to avoid confusion on new quotes, 
        // OR fill it if it's likely they edit the same one. 
        // User asked for "LocalStorage" explicitly.
        // I'll leave Quote No and maybe Receiver blank for now or let them persist.
        // Let's persist QuoteNo.
    }
}

// Export to Excel (CSV)
function exportToExcel() {
    let csv = [];
    // Header
    csv.push(['Description', 'Qty', 'Unit Price', 'Subtotal']);

    // Rows
    const rows = document.querySelectorAll('#items-container .item-row');
    rows.forEach(row => {
        const desc = row.querySelector('.i-desc').value || '';
        const qty = row.querySelector('.i-qty').value || 0;
        const price = row.querySelector('.i-price').value || 0;
        const total = qty * price;
        csv.push([`"${desc}"`, qty, price, total]);
    });

    // Totals
    const subTotal = document.getElementById('disp_subtotal').innerText.replace('Rs ', '').replace(/,/g, '');
    csv.push([]); // Empty row
    csv.push(['', '', 'Subtotal', subTotal]);
    csv.push(['', '', 'Total', subTotal]);

    // Download
    const csvContent = "data:text/csv;charset=utf-8," + csv.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "dm_quote_" + getValue('quoteNo') + ".csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function resetForm() {
    if (confirm('Clear all fields?')) {
        document.getElementById('receiverName').value = '';
        document.getElementById('receiverAddress').value = '';
        document.getElementById('items-container').innerHTML = '';
        addItem(); // Add one empty row
        updatePreview();
    }
}
