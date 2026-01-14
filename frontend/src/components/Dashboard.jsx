import React from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    Filler
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

const Dashboard = ({ data }) => {
    if (!data) return null;

    const { summary, chartData, tableData } = data;

    if (!chartData || !chartData.labels) {
        return <div className="p-4 text-center text-muted">No chart data available</div>;
    }

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: false
            },
            tooltip: {
                backgroundColor: '#1e293b',
                padding: 12,
                titleFont: { family: "'Outfit', sans-serif", size: 14 },
                bodyFont: { family: "'Inter', sans-serif", size: 13 },
                cornerRadius: 8,
                displayColors: false,
            }
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: { font: { family: "'Inter', sans-serif" }, color: '#64748b' }
            },
            y: {
                grid: { color: '#f1f5f9', borderDash: [5, 5] },
                ticks: { font: { family: "'Inter', sans-serif" }, color: '#64748b' }
            }
        },
        interaction: {
            mode: 'index',
            intersect: false,
        },
    };

    const priceChartData = {
        labels: chartData.labels,
        datasets: [
            {
                label: 'Price Per SqFt (₹)',
                data: chartData.price || chartData.values || [],
                borderColor: '#4f46e5',
                backgroundColor: 'rgba(79, 70, 229, 0.2)',
                borderWidth: 3,
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#ffffff',
                pointBorderColor: '#4f46e5',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6,
            },
        ],
    };

    const demandChartData = {
        labels: chartData.labels,
        datasets: [
            {
                label: 'Units Sold',
                data: chartData.demand || [],
                backgroundColor: 'rgba(16, 185, 129, 0.8)', // Emerald 500
                borderRadius: 6,
                hoverBackgroundColor: '#10b981',
            },
        ],
    };

    const growthChartData = {
        labels: chartData.labels,
        datasets: [
            {
                label: 'Growth Rate (%)',
                data: chartData.growth || [],
                borderColor: '#e11d48', // Rose 600
                backgroundColor: 'rgba(225, 29, 72, 0.1)',
                borderWidth: 2,
                borderDash: [5, 5],
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#fff',
                pointBorderColor: '#e11d48',
                pointRadius: 4,
            },
        ],
    };

    return (
        <div className="container-fluid p-0">
            {/* Summary Section */}
            <div className="glass-card mb-4 fade-in delay-1 overflow-hidden">
                <div className="p-4 border-bottom bg-light bg-opacity-50">
                    <div className="d-flex align-items-center">
                        <div className="bg-primary bg-opacity-10 p-2 rounded-3 text-primary me-3">
                            <i className="bi bi-robot fs-4"></i>
                        </div>
                        <h5 className="mb-0 fw-bold">AI Analysis</h5>
                    </div>
                </div>
                <div className="p-4 bg-white">
                    <p className="mb-0 fs-5 text-secondary lh-base">{summary}</p>
                </div>
            </div>

            <div className="row g-4 mb-4">
                {/* Price Chart Section */}
                <div className="col-lg-6 fade-in delay-2">
                    <div className="glass-card h-100 bg-white">
                        <div className="p-4 border-bottom d-flex justify-content-between align-items-center">
                            <h5 className="mb-0 fw-bold">Price Trends</h5>
                            <span className="badge bg-primary bg-opacity-10 text-primary px-3 py-2 rounded-pill">
                                <i className="bi bi-graph-up me-1"></i> Price
                            </span>
                        </div>
                        <div className="p-4" style={{ height: '350px' }}>
                            <Line options={chartOptions} data={priceChartData} />
                        </div>
                    </div>
                </div>

                {/* Demand Chart Section */}
                <div className="col-lg-6 fade-in delay-2">
                    <div className="glass-card h-100 bg-white">
                        <div className="p-4 border-bottom d-flex justify-content-between align-items-center">
                            <h5 className="mb-0 fw-bold">Demand Trends</h5>
                            <span className="badge bg-success bg-opacity-10 text-success px-3 py-2 rounded-pill">
                                <i className="bi bi-bar-chart-fill me-1"></i> Volume
                            </span>
                        </div>
                        <div className="p-4" style={{ height: '350px' }}>
                            <Bar options={chartOptions} data={demandChartData} />
                        </div>
                    </div>
                </div>

                {/* Growth Chart Section - New Full Width Row */}
                <div className="col-12 fade-in delay-2">
                    <div className="glass-card h-100 bg-white">
                        <div className="p-4 border-bottom d-flex justify-content-between align-items-center">
                            <h5 className="mb-0 fw-bold">Yearly Growth Rate</h5>
                            <span className="badge bg-danger bg-opacity-10 text-danger px-3 py-2 rounded-pill">
                                <i className="bi bi-activity me-1"></i> % Change
                            </span>
                        </div>
                        <div className="p-4" style={{ height: '300px' }}>
                            <Line options={chartOptions} data={growthChartData} />
                        </div>
                    </div>
                </div>
            </div>

            <div className="row g-4">
                {/* Table Section */}
                <div className="col-12 fade-in delay-3">
                    <div className="glass-card h-100 bg-white d-flex flex-column">
                        <div className="p-4 border-bottom d-flex justify-content-between align-items-center">
                            <h5 className="mb-0 fw-bold">Market Data</h5>
                            <button className="btn btn-sm btn-outline-primary rounded-pill" onClick={() => {
                                const headers = Object.keys(tableData[0]).join(',');
                                const rows = tableData.map(row => Object.values(row).join(','));
                                const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join('\n');
                                const encodedUri = encodeURI(csvContent);
                                const link = document.createElement("a");
                                link.setAttribute("href", encodedUri);
                                link.setAttribute("download", "real_estate_data.csv");
                                document.body.appendChild(link);
                                link.click();
                            }}>
                                <i className="bi bi-download me-1"></i> Export
                            </button>
                        </div>
                        <div className="flex-grow-1 overflow-auto">
                            <table className="table table-hover align-middle mb-0">
                                <thead className="bg-light sticky-top">
                                    <tr>
                                        {tableData.length > 0 && Object.keys(tableData[0]).map((key) => (
                                            <th key={key} className="px-4 py-3 text-secondary text-uppercase fw-bold" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}>
                                                {key.replace(/_/g, ' ')}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {tableData.map((row, index) => (
                                        <tr key={index}>
                                            {Object.values(row).map((val, i) => (
                                                <td key={i} className="px-4 py-3 fw-medium text-dark border-bottom-0">
                                                    {val}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
