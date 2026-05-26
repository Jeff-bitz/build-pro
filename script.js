// NAVIGATION SYSTEM
const navItems = document.querySelectorAll('.nav-item');
const views = document.querySelectorAll('.page-view');

navItems.forEach(item => {
    item.addEventListener('click', () => {
        navItems.forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');

        const target = item.getAttribute('data-target');
        views.forEach(view => {
            view.style.display = (view.id === 'view-' + target) ? 'block' : 'none';
        });
    });
});

// SET LIVE DATE
document.getElementById('live-date').innerText = new Date().toDateString();

// FORM HANDLERS (SQL OBJECT PREPARATION)
document.getElementById('form-project').addEventListener('submit', function(e) {
    e.preventDefault();
    const data = {
        name: document.getElementById('p_name').value,
        location: document.getElementById('p_loc').value,
        budget: document.getElementById('p_budget').value,
        paid: document.getElementById('p_paid').value
    };
    console.log("SENDING TO BACKEND (PROJECT):", data);
    alert("Project Data Captured for SQL!");
});

document.getElementById('form-employee').addEventListener('submit', function(e) {
    e.preventDefault();
    const data = {
        fname: document.getElementById('emp_fname').value,
        lname: document.getElementById('emp_lname').value,
        title: document.getElementById('emp_title').value,
        cat: document.getElementById('emp_cat').value
    };
    console.log("SENDING TO BACKEND (EMPLOYEE):", data);
    alert("Employee Data Captured for SQL!");
});



// 2. Handle Supplier Form Submission
const supplierForm = document.getElementById('form-supplier');
if (supplierForm) {
    supplierForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = new FormData();
        formData.append('company_name', document.getElementById('s_name').value);
        formData.append('reg_no', document.getElementById('s_reg').value);
        formData.append('contact', document.getElementById('s_contact').value);
        formData.append('phone', document.getElementById('s_phone').value);
        formData.append('email', document.getElementById('s_email').value);

        try {
            const response = await fetch('insert_supplier.php', {
                method: 'POST',
                body: formData
            });
            const result = await response.text();
            alert("Supplier Status: " + result);
            supplierForm.reset();
            fetchTableData('suppliers'); // Refresh the supplier list
        } catch (error) {
            console.error("Error saving supplier:", error);
        }
    });
}