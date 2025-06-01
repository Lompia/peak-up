// Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, collection, query, where, getDocs, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXx",
  authDomain: "peakup-xxxxx.firebaseapp.com",
  projectId: "peakup-xxxxx",
  storageBucket: "peakup-xxxxx.appspot.com",
  messagingSenderId: "xxxxxxxxxxxx",
  appId: "1:xxxxxxxxxxxx:web:xxxxxxxxxxxxxxxxxxxx"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// DOM Elements
const dateFilter = document.getElementById('dateFilter');
const statsOverview = document.querySelector('.stats-overview');
const revenueChart = document.getElementById('revenueChart');
const orderDistributionChart = document.getElementById('orderDistributionChart');
const userTypeChart = document.getElementById('userTypeChart');
const userActivityChart = document.getElementById('userActivityChart');
const vendorList = document.querySelector('.vendor-list');
const itemsGrid = document.querySelector('.items-grid');

// Chart.js Configuration
Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.color = '#666666';
Chart.defaults.borderColor = '#e0e0e0';

// Initialize Charts
let revenueChartInstance;
let orderDistributionChartInstance;
let userTypeChartInstance;
let userActivityChartInstance;

// Date Range Options
const dateRanges = {
    '7days': 'Last 7 Days',
    '30days': 'Last 30 Days',
    '90days': 'Last 90 Days',
    'year': 'This Year'
};

// Initialize the dashboard
async function initializeDashboard() {
    showLoading(true);
    await checkAuthState();
    await loadAnalyticsData();
    setupEventListeners();
    showLoading(false);
}

// Setup Event Listeners
function setupEventListeners() {
    dateFilter.addEventListener('change', async (e) => {
        await loadAnalyticsData(e.target.value);
    });
}

// Load Analytics Data
async function loadAnalyticsData(dateRange = 'month') {
    try {
        const startDate = getStartDate(dateRange);
        
        // Fetch data from Firebase
        const [orders, users, vendors] = await Promise.all([
            fetchOrders(startDate),
            fetchUsers(),
            fetchVendors()
        ]);

        // Update stats overview
        updateStatsOverview(orders, users, vendors);
        
        // Update charts
        updateRevenueChart(orders, dateRange);
        updateOrderDistributionChart(orders);
        updateUserTypeChart(users);
        updateUserActivityChart(users, dateRange);
        
        // Update vendor performance
        updateVendorPerformance(vendors, orders);
        
        // Update popular items
        updatePopularItems(orders);
    } catch (error) {
        console.error('Error loading analytics data:', error);
        showError('Failed to load analytics data. Please try again.');
    }
}

// Fetch Orders
async function fetchOrders(startDate) {
    const ordersRef = collection(db, 'orders');
    const q = query(
        ordersRef,
        where('timestamp', '>=', startDate),
        orderBy('timestamp', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

// Fetch Users
async function fetchUsers() {
    const usersRef = collection(db, 'users');
    const snapshot = await getDocs(usersRef);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

// Fetch Vendors
async function fetchVendors() {
    const vendorsRef = collection(db, 'vendors');
    const snapshot = await getDocs(vendorsRef);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

// Update Stats Overview
function updateStatsOverview(orders, users, vendors) {
    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum, order) => sum + (order.total || 0), 0);
    const activeUsers = users.filter(user => user.status === 'active').length;
    const activeVendors = vendors.filter(vendor => vendor.status === 'active').length;

    // Update stats cards
    document.getElementById('totalOrders').textContent = totalOrders;
    document.getElementById('totalRevenue').textContent = formatCurrency(totalRevenue);
    document.getElementById('activeUsers').textContent = activeUsers;
    document.getElementById('activeVendors').textContent = activeVendors;
}

// Update Revenue Chart
function updateRevenueChart(orders, dateRange) {
    const labels = getDateLabels(dateRange);
    const revenueData = calculateRevenueData(orders, labels);

    if (revenueChartInstance) {
        revenueChartInstance.destroy();
    }

    revenueChartInstance = new Chart(revenueChart, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Revenue',
                data: revenueData,
                borderColor: '#376c03',
                backgroundColor: 'rgba(55, 108, 3, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: value => formatCurrency(value)
                    }
                }
            }
        }
    });
}

// Update Order Distribution Chart
function updateOrderDistributionChart(orders) {
    const distribution = calculateOrderDistribution(orders);

    if (orderDistributionChartInstance) {
        orderDistributionChartInstance.destroy();
    }

    orderDistributionChartInstance = new Chart(orderDistributionChart, {
        type: 'doughnut',
        data: {
            labels: ['Completed', 'Pending', 'Cancelled'],
            datasets: [{
                data: [
                    distribution.completed,
                    distribution.pending,
                    distribution.cancelled
                ],
                backgroundColor: [
                    '#2ecc71',
                    '#f1c40f',
                    '#e74c3c'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

// Update User Type Chart
function updateUserTypeChart(users) {
    const distribution = calculateUserTypeDistribution(users);

    if (userTypeChartInstance) {
        userTypeChartInstance.destroy();
    }

    userTypeChartInstance = new Chart(userTypeChart, {
        type: 'pie',
        data: {
            labels: ['Students', 'Faculty', 'Vendors'],
            datasets: [{
                data: [
                    distribution.students,
                    distribution.faculty,
                    distribution.vendors
                ],
                backgroundColor: [
                    '#3498db',
                    '#9b59b6',
                    '#e67e22'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

// Update User Activity Chart
function updateUserActivityChart(users, dateRange) {
    const labels = getDateLabels(dateRange);
    const activityData = calculateUserActivityData(users, labels);

    if (userActivityChartInstance) {
        userActivityChartInstance.destroy();
    }

    userActivityChartInstance = new Chart(userActivityChart, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Active Users',
                data: activityData,
                backgroundColor: '#376c03'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            }
        }
    });
}

// Update Vendor Performance
function updateVendorPerformance(vendors, orders) {
    const vendorPerformance = calculateVendorPerformance(vendors, orders);
    
    vendorList.innerHTML = vendorPerformance
        .slice(0, 3)
        .map(vendor => `
            <div class="vendor-card">
                <div class="vendor-info">
                    <h4>${vendor.name}</h4>
                    <p>${vendor.totalOrders} orders</p>
                </div>
                <div class="vendor-revenue">
                    <span>${formatCurrency(vendor.revenue)}</span>
                </div>
            </div>
        `)
        .join('');
}

// Update Popular Items
function updatePopularItems(orders) {
    const popularItems = calculatePopularItems(orders);
    
    itemsGrid.innerHTML = popularItems
        .slice(0, 4)
        .map(item => `
            <div class="item-card">
                <img src="${item.image}" alt="${item.name}">
                <div class="item-info">
                    <h4>${item.name}</h4>
                    <p>${item.quantity} sold</p>
                </div>
            </div>
        `)
        .join('');
}

// Helper Functions
function getStartDate(dateRange) {
    const now = new Date();
    switch (dateRange) {
        case '7days':
            return new Date(now.setDate(now.getDate() - 7));
        case '30days':
            return new Date(now.setDate(now.getDate() - 30));
        case '90days':
            return new Date(now.setDate(now.getDate() - 90));
        case 'year':
            return new Date(now.getFullYear(), 0, 1);
        case 'today':
            return new Date(now.setHours(0, 0, 0, 0));
        case 'week':
            return new Date(now.setDate(now.getDate() - 7));
        case 'month':
            return new Date(now.setMonth(now.getMonth() - 1));
        case 'quarter':
            return new Date(now.setMonth(now.getMonth() - 3));
        default:
            return new Date(now.setDate(now.getDate() - 30));
    }
}

function getDateLabels(dateRange) {
    const labels = [];
    const now = new Date();
    let count;

    switch (dateRange) {
        case 'today':
            count = 24;
            for (let i = 0; i < count; i++) {
                labels.push(`${i}:00`);
            }
            break;
        case 'week':
            count = 7;
            for (let i = count - 1; i >= 0; i--) {
                const date = new Date(now);
                date.setDate(date.getDate() - i);
                labels.push(date.toLocaleDateString('en-US', { weekday: 'short' }));
            }
            break;
        case 'month':
            count = 30;
            for (let i = count - 1; i >= 0; i--) {
                const date = new Date(now);
                date.setDate(date.getDate() - i);
                labels.push(date.getDate());
            }
            break;
        case 'quarter':
            count = 12;
            for (let i = count - 1; i >= 0; i--) {
                const date = new Date(now);
                date.setDate(date.getDate() - (i * 7));
                labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
            }
            break;
        case 'year':
            count = 12;
            for (let i = count - 1; i >= 0; i--) {
                const date = new Date(now);
                date.setMonth(date.getMonth() - i);
                labels.push(date.toLocaleDateString('en-US', { month: 'short' }));
            }
            break;
        default:
            count = 30;
            for (let i = count - 1; i >= 0; i--) {
                const date = new Date(now);
                date.setDate(date.getDate() - i);
                labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
            }
    }

    return labels;
}

function calculateRevenueData(orders, labels) {
    const revenueByDate = {};
    labels.forEach(label => revenueByDate[label] = 0);

    orders.forEach(order => {
        const date = new Date(order.timestamp.toDate());
        let label;
        
        if (labels.length === 24) { // Today
            label = date.getHours() + ':00';
        } else if (labels.length === 7) { // Week
            label = date.toLocaleDateString('en-US', { weekday: 'short' });
        } else if (labels.length === 30) { // Month
            label = date.getDate();
        } else if (labels.length === 12) { // Quarter or Year
            label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        }

        if (revenueByDate.hasOwnProperty(label)) {
            revenueByDate[label] += order.total || 0;
        }
    });

    return labels.map(label => revenueByDate[label]);
}

function calculateOrderDistribution(orders) {
    return {
        completed: orders.filter(order => order.status === 'completed').length,
        pending: orders.filter(order => order.status === 'pending').length,
        cancelled: orders.filter(order => order.status === 'cancelled').length
    };
}

function calculateUserTypeDistribution(users) {
    return {
        students: users.filter(user => user.type === 'student').length,
        faculty: users.filter(user => user.type === 'faculty').length,
        vendors: users.filter(user => user.type === 'vendor').length
    };
}

function calculateUserActivityData(users, labels) {
    const activityByDate = {};
    labels.forEach(label => activityByDate[label] = 0);

    users.forEach(user => {
        if (user.lastLogin) {
            const date = new Date(user.lastLogin.toDate());
            let label;
            
            if (labels.length === 24) { // Today
                label = date.getHours() + ':00';
            } else if (labels.length === 7) { // Week
                label = date.toLocaleDateString('en-US', { weekday: 'short' });
            } else if (labels.length === 30) { // Month
                label = date.getDate();
            } else if (labels.length === 12) { // Quarter or Year
                label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            }

            if (activityByDate.hasOwnProperty(label)) {
                activityByDate[label]++;
            }
        }
    });

    return labels.map(label => activityByDate[label]);
}

function calculateVendorPerformance(vendors, orders) {
    return vendors.map(vendor => {
        const vendorOrders = orders.filter(order => order.vendorId === vendor.id);
        const revenue = vendorOrders.reduce((sum, order) => sum + order.total, 0);
        
        return {
            id: vendor.id,
            name: vendor.name,
            totalOrders: vendorOrders.length,
            revenue: revenue
        };
    }).sort((a, b) => b.revenue - a.revenue);
}

function calculatePopularItems(orders) {
    const itemCounts = {};
    
    orders.forEach(order => {
        order.items.forEach(item => {
            if (!itemCounts[item.id]) {
                itemCounts[item.id] = {
                    id: item.id,
                    name: item.name,
                    image: item.image,
                    quantity: 0
                };
            }
            itemCounts[item.id].quantity += item.quantity;
        });
    });

    return Object.values(itemCounts).sort((a, b) => b.quantity - a.quantity);
}

function formatCurrency(value) {
    return '₱' + value.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function showLoading(show) {
    const loader = document.getElementById('loader');
    if (loader) {
        loader.style.display = show ? 'flex' : 'none';
    }
}

function showError(message) {
    // Implement error notification
    console.error(message);
}

// Initialize the dashboard when the page loads
document.addEventListener('DOMContentLoaded', initializeDashboard);
