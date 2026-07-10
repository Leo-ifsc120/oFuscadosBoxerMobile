
// Global state
const APP_STATE = {
    currentTable: 'clientes',
    editingData: null,
    tableData: {}
};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    setupTabNavigation();
    loadTableContent('clientes');
    setupCrudHandlers();
    setupSearchFunctionality();
});

// Setup tab navigation
function setupTabNavigation() {
    const tableNav = document.getElementById('tableNav');
    if (tableNav) {
        tableNav.addEventListener('show.bs.tab', function(e) {
            const targetId = e.target.getAttribute('data-bs-target').substring(1);
            APP_STATE.currentTable = targetId;
            
            // Clear search when switching tabs
            const searchInput = document.getElementById('search-input');
            if (searchInput) {
                searchInput.value = '';
            }
            
            loadTableContent(targetId);
        });
    }
}

// Load table content via AJAX
function loadTableContent(tableName) {
    const contentDiv = document.getElementById(tableName + '-content');
    const loadingDiv = document.getElementById(tableName + '-loading');

    if (!contentDiv) return;

    if(loadingDiv) loadingDiv.style.display = 'block';
    contentDiv.innerHTML = '';

    // Map table names to PHP files
    const fileMap = {
        'clientes': 'Clientes.php',
        'servicos': 'Servicos.php',
        'veiculos': 'Veiculos.php'
    };

    const fileName = fileMap[tableName] || 'Clientes.php';

    fetch(`./` + fileName + `?table=${tableName}`)
        .then(response => response.text())
        .then(data => {
            if(loadingDiv) loadingDiv.style.display = 'none';
            contentDiv.innerHTML = data;
            addCrudButtons(tableName);
        })
        .catch(error => {
            if(loadingDiv) loadingDiv.style.display = 'none';
            contentDiv.innerHTML = '<div class="alert alert-danger">Erro ao carregar dados</div>';
            console.error('Erro:', error);
        });
}

// Add CRUD buttons to table
function addCrudButtons(tableName) {
    const table = document.querySelector(`#${tableName}-content table`);
    if (!table) return;

    // Add edit and delete buttons to each row
    const rows = table.querySelectorAll('tbody tr');
    rows.forEach((row, index) => {
        const actionCell = document.createElement('td');
        actionCell.className = 'action-cell';
        actionCell.innerHTML = `
            <div class="action-buttons">
                <button class="btn btn-sm btn-warning" onclick="editRow(${index}, '${tableName}')" title="Editar registro">✏️ Editar</button>
                <button class="btn btn-sm btn-danger" onclick="deleteRow(${index}, '${tableName}')" title="Deletar registro">🗑️ Deletar</button>
            </div>
        `;
        row.appendChild(actionCell);
    });

    // Add header for actions
    const thead = table.querySelector('thead tr');
    const actionHeader = document.createElement('th');
    actionHeader.className = 'action-header';
    actionHeader.textContent = 'Ações';
    thead.appendChild(actionHeader);

    // Add Create button
    const contentDiv = document.getElementById(tableName + '-content');
    const createBtn = document.createElement('button');
    createBtn.className = 'btn btn-success mb-3';
    createBtn.innerHTML = '➕ Novo Registro';
    createBtn.title = 'Adicionar novo registro';
    createBtn.onclick = () => openCreateModal(tableName);
    contentDiv.insertBefore(createBtn, table);
}

// Setup CRUD event handlers
function setupCrudHandlers() {
    // Close modal when clicking outside
    document.addEventListener('click', function(event) {
        const modal = document.getElementById('crudModal');
        if (modal && event.target === modal) {
            closeModal();
        }
    });

    // Form submission
    const form = document.getElementById('crudForm');
    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            saveRecord();
        });
    }
}

// Open Create Modal
function openCreateModal(tableName) {
    const modal = document.getElementById('crudModal');
    const modalTitle = document.getElementById('modalTitle');
    const formContent = document.getElementById('formContent');

    modalTitle.textContent = `Criar novo registro em ${tableName}`;
    
    // Get the form HTML and then set auto-increment values
    let formHTML = getFormFields(tableName);
    formContent.innerHTML = formHTML;
    
    // Set auto-increment IDs after form is rendered
    setAutoIncrementValues(tableName);
    
    APP_STATE.editingData = null;
    modal.style.display = 'flex';
}

// Open Edit Modal
function editRow(rowIndex, tableName) {
    const table = document.querySelector(`#${tableName}-content table`);
    const row = table.querySelectorAll('tbody tr')[rowIndex];
    const cells = row.querySelectorAll('td');
    const headers = Array.from(table.querySelectorAll('thead th')).map(h => h.textContent).slice(0, -1);

    const modal = document.getElementById('crudModal');
    const modalTitle = document.getElementById('modalTitle');
    const formContent = document.getElementById('formContent');

    modalTitle.textContent = `Editar registro em ${tableName}`;
    
    let formHTML = '';
    headers.forEach((header, index) => {
        let value = cells[index].textContent.trim();
        
        // Convert display values back to original values
        if (header === 'InStatus') {
            if (value.includes('Ativo')) {
                value = '1';
            } else if (value.includes('Inativo')) {
                value = '0';
            }
        }
        
        const fieldConfig = getFieldConfig(tableName, header);
        formHTML += createFormField(header, fieldConfig.label, fieldConfig.type, value);
    });

    formContent.innerHTML = formHTML;
    
    APP_STATE.editingData = {
        tableName: tableName,
        rowIndex: rowIndex,
        data: headers.reduce((obj, header, index) => {
            let value = cells[index].textContent.trim();
            
            // Convert display values back to original values
            if (header === 'InStatus') {
                if (value.includes('Ativo')) {
                    value = '1';
                } else if (value.includes('Inativo')) {
                    value = '0';
                }
            }
            
            obj[header] = value;
            return obj;
        }, {})
    };

    modal.style.display = 'flex';
}

// Helper function to get field configuration
function getFieldConfig(tableName, fieldName) {
    const fieldConfigs = {
        'clientes': {
            'CdCliente': { label: 'Código Cliente', type: 'number' },
            'DsRazao': { label: 'Razão Social', type: 'text' },
            'DsFantasia': { label: 'Nome Fantasia', type: 'text' },
            'DsTelefone': { label: 'Telefone', type: 'tel' },
            'Dsemail': { label: 'Email', type: 'email' },
            'DsEndereco': { label: 'Endereço', type: 'text' },
            'CdCep': { label: 'CEP', type: 'text' },
            'DsBairro': { label: 'Bairro', type: 'text' },
            'DsCidade': { label: 'Cidade', type: 'text' },
            'DSRegiao': { label: 'Região', type: 'text' },
            'CdCnpjCPF': { label: 'CNPJ/CPF', type: 'text' },
            'DsWattsapp': { label: 'WhatsApp', type: 'tel' },
            'DtCadasto': { label: 'Data Cadastro', type: 'datetime-local' },
            'Nrendereco': { label: 'Nº Endereço', type: 'number' },
            'Dscomplemento': { label: 'Complemento', type: 'text' }
        },
        'servicos': {
            'CdServico': { label: 'Código Serviço', type: 'number' },
            'cdcliente': { label: 'Cliente', type: 'number' },
            'cdveiculo': { label: 'Veículo', type: 'number' },
            'InStatus': { label: 'Status', type: 'number' },
            'DtEntrada': { label: 'Data Entrada', type: 'datetime-local' },
            'DtSaida': { label: 'Data Saída', type: 'datetime-local' },
            'VlordemServicoDesconto': { label: 'Desconto', type: 'number' },
            'VlordemServicoPgAntecipado': { label: 'Pago Antecipado', type: 'number' },
            'DtOrdemServico': { label: 'Data Ordem Serviço', type: 'datetime-local' }
        },
        'veiculos': {
            'CdVeiculo': { label: 'Código Veículo', type: 'number' },
            'DsVeiculo': { label: 'Descrição', type: 'text' },
            'DsPlaca': { label: 'Placa', type: 'text' },
            'DsMarca': { label: 'Marca', type: 'text' },
            'DsModelo': { label: 'Modelo', type: 'text' },
            'DtAnoFabricacao': { label: 'Ano Fabricação', type: 'number' },
            'Dtmodelo': { label: 'Ano Modelo', type: 'number' },
            'Dsproprietario': { label: 'Proprietário', type: 'text' },
            'DsCor': { label: 'Cor', type: 'text' },
            'DsObservacao': { label: 'Observação', type: 'text' },
            'DsCilindrada': { label: 'Cilindrada', type: 'text' },
            'DsCombustivel': { label: 'Combustível', type: 'text' },
            'CdCliente': { label: 'Cliente', type: 'number' },
            'Dsmotor': { label: 'Motor', type: 'text' },
            'dtcadastro': { label: 'Data Cadastro', type: 'datetime-local' }
        },
    };

    const tableConfig = fieldConfigs[tableName] || {};
    return tableConfig[fieldName] || { label: fieldName, type: 'text' };
}

// Helper function to create form field HTML
function createFormField(fieldName, fieldLabel, fieldType, value = '', isAutoIncrement = false) {
    if (fieldType === 'textarea') {
        return `
            <div class="mb-3">
                <label class="form-label">${fieldLabel}</label>
                <textarea class="form-control" name="${fieldName}" rows="3">${value}</textarea>
            </div>
        `;
    }
    
    // Special handling for InStatus field
    if (fieldName === 'InStatus') {
        return `
            <div class="mb-3">
                <label class="form-label">${fieldLabel}</label>
                <select class="form-control" name="${fieldName}">
                    <option value="1" ${value === '1' ? 'selected' : ''}>✓ Ativo</option>
                    <option value="0" ${value === '0' ? 'selected' : ''}>✗ Inativo</option>
                </select>
            </div>
        `;
    }
    
    const readOnlyAttr = isAutoIncrement ? 'readonly' : '';
    const inputClass = isAutoIncrement ? 'form-control bg-light' : 'form-control';
    
    return `
        <div class="mb-3">
            <label class="form-label">${fieldLabel} ${isAutoIncrement ? '<span class="badge bg-info">Auto</span>' : ''}</label>
            <input type="${fieldType}" class="${inputClass}" name="${fieldName}" value="${value}" placeholder="${fieldLabel}" ${readOnlyAttr}>
        </div>
    `;
}

// Helper function to get next ID for auto-increment fields
function getNextId(tableName) {
    const idFieldMap = {
        'clientes': 'CdCliente',
        'servicos': 'CdServico',
        'veiculos': 'CdVeiculo',
    };

    const idField = idFieldMap[tableName];
    if (!idField) return null;

    const table = document.querySelector(`#${tableName}-content table`);
    if (!table) return 1;

    const rows = table.querySelectorAll('tbody tr');
    if (rows.length === 0) return 1;

    // Get the header index for the ID field
    const headers = Array.from(table.querySelectorAll('thead th')).map(h => h.textContent.trim()).slice(0, -1);
    const idFieldIndex = headers.indexOf(idField);
    
    if (idFieldIndex === -1) return rows.length + 1;

    // Find the maximum ID from all rows
    let maxId = 0;
    rows.forEach(row => {
        const idCell = row.cells[idFieldIndex];
        if (idCell) {
            const id = parseInt(idCell.textContent.trim());
            if (!isNaN(id) && id > maxId) {
                maxId = id;
            }
        }
    });

    return maxId + 1;
}

// Helper function to set auto-increment values in the form
function setAutoIncrementValues(tableName) {
    const autoIncrementFields = {
        'clientes': 'CdCliente',
        'servicos': 'CdServico',
        'veiculos': 'CdVeiculo',
    };

    const fieldName = autoIncrementFields[tableName];
    if (!fieldName) return;

    const input = document.querySelector(`input[name="${fieldName}"]`);
    if (input) {
        const nextId = getNextId(tableName);
        input.value = nextId;
        input.readOnly = true;
    }
}

// Delete Row
function deleteRow(rowIndex, tableName) {
    if (confirm('Tem certeza que deseja deletar este registro?')) {
        const table = document.querySelector(`#${tableName}-content table`);
        const row = table.querySelectorAll('tbody tr')[rowIndex];
        row.style.animation = 'fadeOut 0.3s ease';
        setTimeout(() => {
            row.remove();
            showNotification('Registro deletado com sucesso!', 'success');
        }, 300);

        const fileMap = {
            'clientes': 'Clientes.json',
            'servicos': 'Servicos.json',
            'veiculos': 'Veiculos.json'
        };
        const fileName = fileMap[tableName] || 'Clientes.json';

        // Send deletion request to server-side PHP to update JSON file
        fetch('../Crud/deleteRecord.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ file: fileName, index: rowIndex })
        })
        .then(res => res.json())
        .then(result => {
            if (result.success) {
                console.log('Arquivo JSON atualizado com sucesso.');
            } else {
                console.error('Erro ao atualizar arquivo JSON:', result.error);
            }
        })
        .catch(err => console.error('Erro ao atualizar arquivo JSON:', err));
    }

}


// Get form fields based on table
function getFormFields(tableName) {
    const fieldConfigs = {
        'clientes': [
            { name: 'CdCliente', label: 'Código Cliente', type: 'number' },
            { name: 'DsRazao', label: 'Razão Social', type: 'text' },
            { name: 'DsFantasia', label: 'Nome Fantasia', type: 'text' },
            { name: 'DsTelefone', label: 'Telefone', type: 'tel' },
            { name: 'Dsemail', label: 'Email', type: 'email' },
            { name: 'DsEndereco', label: 'Endereço', type: 'text' },
            { name: 'CdCep', label: 'CEP', type: 'text' },
            { name: 'DsBairro', label: 'Bairro', type: 'text' },
            { name: 'DsCidade', label: 'Cidade', type: 'text' },
            { name: 'DSRegiao', label: 'Região', type: 'text' },
            {name: 'CdCnpjCPF', label: 'CNPJ/CPF', type: 'text'},
            {name: 'DsWattsapp', label: 'WhatsApp', type: 'text'},
            {name: 'DtCadasto', label: 'Data de Cadastro', type: 'datetime-local'},
            {name: 'Nrendereco', label: 'Número do Endereço', type: 'text'},
            {name: 'Dscomplemento', label: 'Complemento', type: 'text'}
        ],
        'servicos': [
            { name: 'CdServico', label: 'Código Serviço', type: 'number' },
            { name: 'cdcliente', label: 'Cliente', type: 'number' },
            { name: 'cdveiculo', label: 'Veículo', type: 'number' },
            { name: 'DsAvaria' , label: 'Avaria', type: 'text' },
            { name: 'InStatus', label: 'Status', type: 'select' },
            { name: 'DtEntrada', label: 'Data Entrada', type: 'datetime-local' },
            { name: 'DtSaida', label: 'Data Saída', type: 'datetime-local' },
            { name: 'VlordemServicoDesconto', label: 'Desconto', type: 'number' },
            { name: 'VlordemServicoPgAntecipado', label: 'Pago Antecipado', type: 'number' },
            { name: 'DtOrdemServico', label: 'Data Ordem Serviço', type: 'datetime-local' }
        ],
        'veiculos': [
            { name: 'CdVeiculo', label: 'Código Veículo', type: 'number' },
            { name: 'DsVeiculo', label: 'Descrição', type: 'text' },
            { name: 'DsPlaca', label: 'Placa', type: 'text' },
            { name: 'DsMarca', label: 'Marca', type: 'text' },
            { name: 'DsModelo', label: 'Modelo', type: 'text' },
            { name: 'DtAnoFabricacao', label: 'Ano Fabricação', type: 'number' },
            { name: 'Dtmodelo', label: 'Ano Modelo', type: 'number' },
            { name: 'Dsproprietario', label: 'Proprietário', type: 'text' },
            { name: 'DsCor', label: 'Cor', type: 'text' },
            { name: 'DsObservacao', label: 'Observação', type: 'text' },
            { name: 'DsCilindrada', label: 'Cilindrada', type: 'text' },
            { name: 'DsCombustivel', label: 'Combustível', type: 'text' },
            { name: "Dsrenavam", label: "Renavam", "type": "text"},
            { name: 'CdCliente', label: 'Cliente', type: 'number' },
            { name: 'Dsmotor', label: 'Motor', type: 'text' },
            { name: 'dtcadastro', label: 'Data Cadastro', type: 'datetime-local' }
        ]
    };

    const fields = fieldConfigs[tableName] || [];
    let html = '';

    fields.forEach(field => {
        if (field.type === 'textarea') {
            html += `
                <div class="mb-3">
                    <label class="form-label">${field.label}</label>
                    <textarea class="form-control" name="${field.name}" rows="3"></textarea>
                </div>
            `;
        } else {
            html += `
                <div class="mb-3">
                    <label class="form-label">${field.label}</label>
                    <input type="${field.type}" class="form-control" name="${field.name}" placeholder="${field.label}">
                </div>
            `;
        }
    });

    return html;
}

// Save Record
function saveRecord() {
    const modal = document.getElementById('crudModal');
    const form = document.getElementById('crudForm');
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);

    if (APP_STATE.editingData) {
        // Update mode
        const tableName = APP_STATE.editingData.tableName;
        updateRecord(tableName, APP_STATE.editingData.rowIndex, data);
    } else {
        // Create mode
        createRecord(APP_STATE.currentTable, data);
    }

    closeModal();
}

// Create Record
function createRecord(tableName, data) {
    const table = document.querySelector(`#${tableName}-content table`);
    const headers = Array.from(table.querySelectorAll('thead th')).map(h => h.textContent).slice(0, -1);
    
    const newRow = table.querySelector('tbody').insertRow();
    
    headers.forEach(header => {
        const cell = newRow.insertCell();
        cell.textContent = data[header] || '-';
    });

    const actionCell = newRow.insertCell();
    const rowIndex = table.querySelectorAll('tbody tr').length - 1;
    actionCell.innerHTML = `
        <button class="btn btn-sm btn-warning" onclick="editRow(${rowIndex}, '${tableName}')">✏️ Editar</button>
        <button class="btn btn-sm btn-danger" onclick="deleteRow(${rowIndex}, '${tableName}')">🗑️ Deletar</button>
    `;

    showNotification('Registro criado com sucesso!', 'success');

    // Persist to server JSON
    const fileMap = {
        'clientes': 'Clientes.json',
        'servicos': 'Servicos.json',
        'veiculos': 'Veiculos.json'
    };
    const fileName = fileMap[tableName] || 'Clientes.json';

    fetch('../Crud/insertRecord.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file: fileName, record: data })
    })
    .then(res => res.json())
    .then(result => {
        if (result.success) {
            console.log('Registro inserido no arquivo JSON. Index:', result.index);
        } else {
            console.error('Erro ao inserir no JSON:', result.error);
            showNotification('Erro ao salvar registro no servidor', 'danger');
        }
    })
    .catch(err => {
        console.error('Erro ao inserir no JSON:', err);
        showNotification('Erro ao salvar registro no servidor', 'danger');
    });
}

// Update Record
function updateRecord(tableName, rowIndex, data) {
    const table = document.querySelector(`#${tableName}-content table`);
    const row = table.querySelectorAll('tbody tr')[rowIndex];
    const headers = Array.from(table.querySelectorAll('thead th')).map(h => h.textContent).slice(0, -1);
    
    headers.forEach((header, index) => {
        row.cells[index].textContent = data[header] || '-';
    });

    showNotification('Registro atualizado com sucesso!', 'success');

    // Persist update to server JSON
    const fileMap = {
        'clientes': 'Clientes.json',
        'servicos': 'Servicos.json',
        'veiculos': 'Veiculos.json'
    };
    const fileName = fileMap[tableName] || 'Clientes.json';

    fetch('../Crud/updateRecord.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file: fileName, index: rowIndex, record: data })
    })
    .then(res => res.json())
    .then(result => {
        if (result.success) {
            console.log('Arquivo JSON atualizado com sucesso.');
        } else {
            console.error('Erro ao atualizar arquivo JSON:', result.error);
            showNotification('Erro ao atualizar registro no servidor', 'danger');
        }
    })
    .catch(err => {
        console.error('Erro ao atualizar arquivo JSON:', err);
        showNotification('Erro ao atualizar registro no servidor', 'danger');
    });
}

// Close Modal
function closeModal() {
    const modal = document.getElementById('crudModal');
    modal.style.display = 'none';
    const form = document.getElementById('crudForm');
    form.reset();
    APP_STATE.editingData = null;
}

// Show notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `alert alert-${type} alert-dismissible fade show`;
    notification.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    notification.style.position = 'fixed';
    notification.style.top = '20px';
    notification.style.right = '20px';
    notification.style.zIndex = '9999';
    notification.style.minWidth = '300px';

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.remove();
    }, 4000);
}

// Add fade out animation
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        from { opacity: 1; }
        to { opacity: 0; }
    }
`;
document.head.appendChild(style);

// ========== SEARCH BY INDEX FUNCTIONALITY ==========

function setupSearchFunctionality() {
    const searchInput = document.getElementById('search-input');
    const clearBtn = document.getElementById('clear-search-btn');
    
    if (searchInput) {
        // Search on input (real-time filtering)
        searchInput.addEventListener('input', function() {
            filterTableByIndex(this.value.trim());
        });
    }
    
    if (clearBtn) {
        // Clear search when button is clicked
        clearBtn.addEventListener('click', function() {
            searchInput.value = '';
            searchInput.focus();
            filterTableByIndex('');
            showNotification('Busca limpa', 'info');
        });
    }
}

function filterTableByIndex(searchValue) {
    const currentTableName = APP_STATE.currentTable;
    const table = document.querySelector(`#${currentTableName}-content table`);
    
    if (!table) return;
    
    const rows = table.querySelectorAll('tbody tr');
    let visibleCount = 0;
    
    // Get the ID field name for current table
    const idFieldMap = {
        'clientes': 'CdCliente',
        'servicos': 'CdServico',
        'veiculos': 'CdVeiculo'
    };
    
    const idFieldName = idFieldMap[currentTableName] || 'Cd';
    const headerCells = Array.from(table.querySelectorAll('thead th')).map(h => h.textContent.trim());
    const idColumnIndex = headerCells.findIndex(h => h.includes('Cd')); // Get the first 'Cd' column
    
    if (searchValue === '') {
        // Show all rows if search is empty
        rows.forEach(row => {
            row.style.display = '';
        });
        visibleCount = rows.length;
    } else {
        // Filter rows by search value
        rows.forEach(row => {
            const cells = row.querySelectorAll('td');
            let matches = false;
            
            // Search in all cells, prioritizing the ID column
            for (let i = 0; i < cells.length - 1; i++) { // Exclude action buttons column
                const cellText = cells[i].textContent.trim().toLowerCase();
                const searchLower = searchValue.toLowerCase();
                
                // Exact match in ID column (first priority)
                if (i === 0 && cellText === searchLower) {
                    matches = true;
                    break;
                }
                
                // Partial match in any column
                if (cellText.includes(searchLower)) {
                    matches = true;
                    break;
                }
                
                // Numeric ID search (e.g., search "5" finds "5", "50", "505")
                if (!isNaN(searchValue) && cellText.startsWith(searchLower)) {
                    matches = true;
                    break;
                }
            }
            
            row.style.display = matches ? '' : 'none';
            if (matches) visibleCount++;
        });
    }
    
    // Show/hide "no results" message
    showSearchResults(visibleCount, searchValue);
    
    // Log search activity
    console.log(`[Search] Filter: "${searchValue}" | Visible rows: ${visibleCount}/${rows.length}`);
}

function showSearchResults(visibleCount, searchValue) {
    const currentTableName = APP_STATE.currentTable;
    const table = document.querySelector(`#${currentTableName}-content table`);
    const contentDiv = document.getElementById(currentTableName + '-content');
    
    if (!table) return;
    
    // Remove existing result message
    const existingMessage = contentDiv.querySelector('.search-result-message');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    // Add new result message if filtering
    if (searchValue !== '') {
        const totalRows = table.querySelectorAll('tbody tr').length;
        const message = document.createElement('div');
        message.className = 'alert alert-info search-result-message';
        message.innerHTML = `
            🔍 <strong>Resultados:</strong> ${visibleCount} de ${totalRows} registros encontrados
            ${visibleCount === 0 ? '<br><em>Nenhum registro corresponde à busca. Tente outro ID ou termo.</em>' : ''}
        `;
        table.parentNode.insertBefore(message, table);
    }
}
