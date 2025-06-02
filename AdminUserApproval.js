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
const confirmationModal = document.getElementById('confirmationModal')
const menuToggle = document.getElementById('menuToggle')
const sidebar = document.querySelector('.sidebar')

// State
let currentUserType = 'all'
let currentStatus = 'all'
let unsubscribeUsers = null

// Initialize page
document.addEventListener('DOMContentLoaded', () => {
    startUserMonitoring()
    setupEventListeners()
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
    document.querySelector('.close-modal').addEventListener('click', () => {
        confirmationModal.classList.remove('active')
    })

    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === confirmationModal) {
            confirmationModal.classList.remove('active')
        }
    })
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

// Create table row for user
function createUserRow(userData) {
    const tr = document.createElement('tr')
    tr.id = `user-${userData.id}`

    // Get name from personal info or fallback to other fields
    const firstName = userData.personal?.givenName || userData.firstName || ''
    const lastName = userData.personal?.familyName || userData.lastName || ''
    const fullName = `${firstName} ${lastName}`.trim() || 'N/A'

    tr.innerHTML = `
        <td>${fullName}</td>
        <td>${userData.email || 'N/A'}</td>
        <td>${userData.userType === 'student' ? 'Student' : 'Faculty'}</td>
        <td>${userData.studentId || userData.facultyId || 'N/A'}</td>
        <td>
            <select class="status-select" data-user-id="${userData.id}" data-user-type="${userData.userType}" data-current-status="${userData.status || 'pending'}">
                <option value="pending" ${userData.status === 'pending' ? 'selected' : ''}>Pending</option>
                <option value="confirmed" ${userData.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                <option value="rejected" ${userData.status === 'rejected' ? 'selected' : ''}>Rejected</option>
            </select>
        </td>
        <td>
            <button class="action-btn confirm-btn" onclick="updateUserStatus('${userData.id}', '${userData.userType}', 'confirmed')">
                Confirm
            </button>
            <button class="action-btn reject-btn" onclick="updateUserStatus('${userData.id}', '${userData.userType}', 'rejected')">
                Reject
            </button>
        </td>
    `

    // Add event listener for status select
    const statusSelect = tr.querySelector('.status-select')
    statusSelect.addEventListener('change', (e) => {
        const newStatus = e.target.value
        const userId = e.target.dataset.userId
        const userType = e.target.dataset.userType
        showConfirmationModal(userId, userType, newStatus)
    })

    return tr
}

// Show confirmation modal
function showConfirmationModal(userId, userType, newStatus) {
    const modal = document.getElementById('confirmationModal')
    const confirmBtn = modal.querySelector('.confirm-btn')
    const cancelBtn = modal.querySelector('.cancel-btn')

    // Update modal content
    modal.querySelector('.modal-body p').textContent = 
        `Are you sure you want to change this user's status to ${newStatus}?`

    // Remove existing event listeners
    const newConfirmBtn = confirmBtn.cloneNode(true)
    const newCancelBtn = cancelBtn.cloneNode(true)
    confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn)
    cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn)

    // Add new event listeners
    newConfirmBtn.addEventListener('click', () => {
        updateUserStatus(userId, userType, newStatus)
        modal.classList.remove('active')
    })

    newCancelBtn.addEventListener('click', () => {
        // Reset select to previous value
        const select = document.querySelector(`select[data-user-id="${userId}"]`)
        if (select) {
            const currentStatus = select.getAttribute('data-current-status')
            select.value = currentStatus
        }
        modal.classList.remove('active')
    })

    modal.classList.add('active')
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
        message.className = `status-message ${newStatus}`
        message.textContent = `User status updated to ${newStatus}`
        document.body.appendChild(message)
        setTimeout(() => message.remove(), 3000)

        console.log(`User ${userId} status updated to ${newStatus}`)
    } catch (error) {
        console.error('Error updating user status:', error)
        // Reset select to previous value
        const select = document.querySelector(`select[data-user-id="${userId}"]`)
        if (select) {
            const currentStatus = select.getAttribute('data-current-status')
            select.value = currentStatus
        }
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
    const rows = usersTableBody.getElementsByTagName('tr')
    let visibleCount = 0

    for (const row of rows) {
        const userType = row.querySelector('.status-select').dataset.userType
        const status = row.querySelector('.status-select').value
        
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