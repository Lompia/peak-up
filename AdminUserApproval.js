// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
    authDomain: "login-3350f.firebaseapp.com",
    projectId: "login-3350f",
    storageBucket: "login-3350f.appspot.com",
    messagingSenderId: "39316395839",
    appId: "1:39316395839:web:d685f27adbe81961d1658a",
}

// Initialize Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig)
}

const auth = firebase.auth()
const db = firebase.firestore()

// DOM Elements
const loadingSpinner = document.getElementById('loadingSpinner')
const noUsersMessage = document.getElementById('noUsersMessage')
const usersTableBody = document.getElementById('usersTableBody')
const userTypeFilter = document.getElementById('userTypeFilter')
const statusFilter = document.getElementById('statusFilter')
const menuToggle = document.getElementById('menuToggle')
const sidebar = document.querySelector('.sidebar')
const rejectModal = document.getElementById('rejectModal')

// State
let currentUserType = 'all'
let currentStatus = 'all'
let unsubscribeUsers = null
let pendingRejection = null
let sortDirection = 'asc'
let currentSort = {
    column: null,
    direction: 'asc'
}

// Initialize page
document.addEventListener('DOMContentLoaded', () => {
    startUserMonitoring()
    setupEventListeners()
    setupPendingAccountsCheck()
})

// Setup event listeners
function setupEventListeners() {
    // Filter changes
    userTypeFilter.addEventListener('change', (e) => {
        currentUserType = e.target.value
        applyFilters()
    })

    statusFilter.addEventListener('change', (e) => {
        currentStatus = e.target.value
        applyFilters()
    })

    // Mobile menu toggle
    menuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('active')
    })

    // Sign out
    document.getElementById('sidebar-signout').addEventListener('click', (e) => {
        e.preventDefault()
        auth.signOut().then(() => {
            window.location.href = 'index.html'
        })
    })

    // Modal close button
    rejectModal.querySelector('.close-modal').addEventListener('click', () => {
        closeRejectModal()
    })

    // Modal cancel button
    rejectModal.querySelector('.cancel-btn').addEventListener('click', () => {
        closeRejectModal()
    })

    // Modal confirm button
    rejectModal.querySelector('.confirm-reject-btn').addEventListener('click', async () => {
        if (pendingRejection) {
            const { userId, userType, email } = pendingRejection
            closeRejectModal()
            await performUserRejection(userId, userType, email)
        }
    })

    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === rejectModal) {
            closeRejectModal()
        }
    })

    // Add event listener for status sorting
    document.getElementById('statusSort').addEventListener('click', () => {
        const statusHeader = document.getElementById('statusSort');
        sortDirection = statusHeader.classList.contains('asc') ? 'desc' : 'asc';
        statusHeader.classList.toggle('asc');
        
        const tbody = document.getElementById('usersTableBody');
        const rows = Array.from(tbody.querySelectorAll('tr'));
        
        rows.sort((a, b) => {
            const statusA = a.querySelector('[data-status]').dataset.status;
            const statusB = b.querySelector('[data-status]').dataset.status;
            
            return sortDirection === 'asc' 
                ? statusA.localeCompare(statusB)
                : statusB.localeCompare(statusA);
        });
        
        tbody.innerHTML = '';
        rows.forEach(row => tbody.appendChild(row));
    });

    // Add sorting functionality to all sortable headers
    document.querySelectorAll('th.sortable').forEach(header => {
        header.addEventListener('click', () => {
            const columnId = header.id.replace('Sort', '');
            
            // Reset all sort icons
            document.querySelectorAll('th.sortable i').forEach(icon => {
                icon.className = 'fas fa-sort';
            });

            // Update sort direction
            if (currentSort.column === columnId) {
                currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
            } else {
                currentSort.column = columnId;
                currentSort.direction = 'asc';
            }

            // Update sort icon
            const icon = header.querySelector('i');
            icon.className = `fas fa-sort-${currentSort.direction === 'asc' ? 'up' : 'down'}`;

            sortUsers(columnId, currentSort.direction);
        });
    });
}

// Start monitoring users in real-time
function startUserMonitoring() {
    showLoading(true)

    // Clean up existing listener if any
    if (unsubscribeUsers) {
        unsubscribeUsers()
    }

    // Set up real-time listener for both student and faculty collections
    const studentsQuery = db.collection('students')
    const facultyQuery = db.collection('faculty')

    // Combine listeners for both collections
    Promise.all([
        setupCollectionListener(studentsQuery, 'student'),
        setupCollectionListener(facultyQuery, 'faculty')
    ]).then(() => {
        showLoading(false)
    }).catch(error => {
        console.error('Error setting up listeners:', error)
        showLoading(false)
    })
}

// Setup listener for a specific collection
function setupCollectionListener(query, userType) {
    return new Promise((resolve) => {
        const unsubscribe = query.onSnapshot(snapshot => {
            snapshot.docChanges().forEach(change => {
                const userData = {
                    id: change.doc.id,
                    ...change.doc.data(),
                    userType: userType
                }

                if (change.type === 'added' || change.type === 'modified') {
                    updateUserInTable(userData)
                } else if (change.type === 'removed') {
                    removeUserFromTable(userData.id)
                }
            })

            resolve(unsubscribe)
        }, error => {
            console.error(`Error listening to ${userType} collection:`, error)
            resolve(null)
        })
    })
}

// Update or add user in the table
function updateUserInTable(userData) {
    const existingRow = document.getElementById(`user-${userData.id}`)
    const shouldDisplay = shouldShowUser(userData)

    if (existingRow && !shouldDisplay) {
        existingRow.remove()
        checkEmptyState()
        return
    }

    if (!shouldDisplay) {
        return
    }

    const userRow = createUserRow(userData)

    if (existingRow) {
        existingRow.replaceWith(userRow)
    } else {
        usersTableBody.appendChild(userRow)
    }

    checkEmptyState()
}

// Remove user from table
function removeUserFromTable(userId) {
    const row = document.getElementById(`user-${userId}`)
    if (row) {
        row.remove()
        checkEmptyState()
    }
}

// Show rejection confirmation modal
function showRejectModal(userId, userType, email) {
    pendingRejection = { userId, userType, email }
    rejectModal.classList.add('active')
}

// Close rejection modal
function closeRejectModal() {
    rejectModal.classList.remove('active')
    pendingRejection = null
}

// Create table row for user
function createUserRow(userData) {
    const tr = document.createElement('tr')
    tr.id = `user-${userData.id}`

    // Get name from personal info or fallback to other fields
    const firstName = userData.personal?.givenName || userData.firstName || ''
    const lastName = userData.personal?.familyName || userData.lastName || ''
    const fullName = `${firstName} ${lastName}`.trim() || 'N/A'

    const isPending = !userData.status || userData.status === 'pending'

    tr.innerHTML = `
        <td>${fullName}</td>
        <td>${userData.userType === 'student' ? 'Student' : 'Faculty'}</td>
        <td data-status="${userData.status || 'pending'}">
            ${isPending ? `
                <select class="status-select" data-user-id="${userData.id}" data-user-type="${userData.userType}">
                    <option value="pending" selected>Pending</option>
                    <option value="confirmed">Confirmed</option>
                </select>
            ` : `
                <span class="status-badge ${userData.status}">
                    ${userData.status}
                </span>
            `}
        </td>
        <td>
            ${isPending ? `
                <button class="action-btn reject-btn" onclick="showRejectModal('${userData.id}', '${userData.userType}', '${userData.email}')">
                    Reject
                </button>
            ` : ''}
        </td>
    `

    // Add event listener for status select if it exists
    const statusSelect = tr.querySelector('.status-select')
    if (statusSelect) {
        statusSelect.addEventListener('change', async (e) => {
            const newStatus = e.target.value
            if (newStatus === 'confirmed') {
                await updateUserStatus(userData.id, userData.userType, newStatus)
            }
        })
    }

    return tr
}

// Update user status in Firestore
async function updateUserStatus(userId, userType, newStatus) {
    try {
        showLoading(true)
        const collectionName = userType === 'student' ? 'students' : 'faculty'
        
        await db.collection(collectionName).doc(userId).update({
            status: newStatus,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        })

        // Show success message
        const message = document.createElement('div')
        message.className = 'status-message success'
        message.textContent = `User status updated to ${newStatus}`
        document.body.appendChild(message)
        setTimeout(() => message.remove(), 3000)

        console.log(`User ${userId} status updated to ${newStatus}`)
    } catch (error) {
        console.error('Error updating user status:', error)
        const message = document.createElement('div')
        message.className = 'status-message error'
        message.textContent = 'Error updating user status. Please try again.'
        document.body.appendChild(message)
        setTimeout(() => message.remove(), 3000)
    } finally {
        showLoading(false)
    }
}

// Perform the actual user rejection
async function performUserRejection(userId, userType, email) {
    try {
        showLoading(true)
        const collectionName = userType === 'student' ? 'students' : 'faculty'
        
        // Delete from Firestore
        await db.collection(collectionName).doc(userId).delete()

        // Delete from Auth
        const users = await auth.listUsers()
        const userToDelete = users.find(user => user.email === email)
        if (userToDelete) {
            await auth.deleteUser(userToDelete.uid)
        }

        // Show success message
        const message = document.createElement('div')
        message.className = 'status-message rejected'
        message.textContent = 'User has been rejected and removed'
        document.body.appendChild(message)
        setTimeout(() => message.remove(), 3000)

        console.log(`User ${userId} has been rejected and removed`)
    } catch (error) {
        console.error('Error rejecting user:', error)
        const message = document.createElement('div')
        message.className = 'status-message error'
        message.textContent = 'Error rejecting user. Please try again.'
        document.body.appendChild(message)
        setTimeout(() => message.remove(), 3000)
    } finally {
        showLoading(false)
    }
}

// Check if user should be shown based on current filters
function shouldShowUser(userData) {
    const matchesUserType = currentUserType === 'all' || userData.userType === currentUserType
    const matchesStatus = currentStatus === 'all' || userData.status === currentStatus
    return matchesUserType && matchesStatus
}

// Apply filters to table
function applyFilters() {
    if (!usersTableBody) return; // Exit if table body doesn't exist
    
    const rows = usersTableBody.getElementsByTagName('tr')
    let visibleCount = 0

    for (const row of rows) {
        if (!row.cells || row.cells.length < 4) continue; // Skip if row doesn't have enough cells
        
        // Get user type from the cell text
        const userTypeCell = row.cells[1] // Changed from [2] to [1] to match the table structure
        if (!userTypeCell) continue;
        const userType = userTypeCell.textContent.toLowerCase().includes('student') ? 'student' : 'faculty'

        // Get status from either select or badge
        const statusCell = row.cells[2] // Changed from [4] to [2] to match the table structure
        if (!statusCell) continue;
        
        let status = 'pending';
        const statusSelect = statusCell.querySelector('.status-select')
        if (statusSelect) {
            status = statusSelect.value;
        } else {
            const statusBadge = statusCell.querySelector('.status-badge')
            if (statusBadge && statusBadge.classList.length > 0) {
                // Get the first class that isn't 'status-badge'
                const statusClass = Array.from(statusBadge.classList).find(cls => cls !== 'status-badge');
                status = statusClass || 'pending';
            }
        }
        
        const matchesUserType = currentUserType === 'all' || userType === currentUserType
        const matchesStatus = currentStatus === 'all' || status === currentStatus

        if (matchesUserType && matchesStatus) {
            row.style.display = ''
            visibleCount++
        } else {
            row.style.display = 'none'
        }
    }

    checkEmptyState()
}

// Check and update empty state visibility
function checkEmptyState() {
    const hasVisibleRows = Array.from(usersTableBody.getElementsByTagName('tr'))
        .some(row => row.style.display !== 'none')

    if (hasVisibleRows) {
        noUsersMessage.style.display = 'none'
        usersTableBody.parentElement.style.display = 'table'
    } else {
        noUsersMessage.style.display = 'flex'
        usersTableBody.parentElement.style.display = 'none'
    }
}

// Show/hide loading spinner
function showLoading(show) {
    loadingSpinner.style.display = show ? 'flex' : 'none'
}

function sortUsers(column, direction) {
    const tbody = document.getElementById('usersTableBody');
    const rows = Array.from(tbody.getElementsByTagName('tr'));

    const sortedRows = rows.sort((a, b) => {
        let aValue = getValueFromRow(a, column);
        let bValue = getValueFromRow(b, column);
        
        if (direction === 'desc') {
            [aValue, bValue] = [bValue, aValue];
        }
        
        return aValue.localeCompare(bValue, undefined, {numeric: true});
    });

    tbody.innerHTML = '';
    sortedRows.forEach(row => tbody.appendChild(row));
}

function getValueFromRow(row, column) {
    switch(column) {
        case 'name':
            return row.querySelector('.user-name').textContent;
        case 'status':
            return row.querySelector('.status-badge').textContent;
        default:
            return '';
    }
}

// Check for new pending accounts periodically
function setupPendingAccountsCheck() {
    let lastCheck = new Date();

    setInterval(async () => {
        const usersRef = collection(db, 'users');
        const q = query(
            usersRef,
            where('status', '==', 'pending'),
            where('createdAt', '>', lastCheck)
        );

        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
            snapshot.forEach(doc => {
                const user = doc.data();
                showNotification(`New pending ${user.userType} account: ${user.name}`);
            });
        }

        lastCheck = new Date();
    }, 60000); // Check every minute
}

function showNotification(message) {
    const container = document.getElementById('notificationContainer');
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.innerHTML = `
        <i class="fas fa-user-clock"></i>
        <span>${message}</span>
    `;

    container.appendChild(toast);

    // Remove notification after 5 seconds
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}