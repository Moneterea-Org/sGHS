"use client";
import React, { useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';

export default function TransparencyArea() {
  const [activeTab, setActiveTab] = useState<string>('live-reserves');
  
  const tabs = [
    { id: 'live-reserves', label: 'Live Reserves', icon: '' },
    { id: 'attestations', label: 'Attestations', icon: '' },
    // { id: 'breakdown', label: 'Reserve Breakdown', icon: '' },
    { id: 'redemption', label: 'Redemption Performance', icon: '⏱' },
    // { id: 'regulatory', label: 'Regulatory & Audits', icon: '' },
    // { id: 'verify', label: 'Verify Yourself', icon: '' }
  ];

  // Reserve breakdown data
  const reserveData = [
    { name: 'Cash Deposits (GHS)', value: 337500000, percentage: 75 },
    { name: 'GoG T-Bills (Short-term)', value: 112500000, percentage: 25 }
  ];

  const COLORS = ['#000000', '#ffffff'];

  // Redemption volume data over time
  const redemptionData = [
    { month: 'Jan', volume: 2500000.00 },
    { month: 'Feb', volume: 3200000.00 },
    { month: 'Mar', volume: 4100000.00 },
    { month: 'Apr', volume: 3800000.00 },
    { month: 'May', volume: 5200000.00 },
    { month: 'Jun', volume: 6100000.00 },
    { month: 'Jul', volume: 7400000.00 },
    { month: 'Aug', volume: 8200000.00 },
    { month: 'Sep', volume: 9100000.00 },
    { month: 'Oct', volume: 10500000.00 },
    { month: 'Nov', volume: 12000000.00 },
    { month: 'Dec', volume: 13200000.00 }
  ];

  const renderTabContent = () => {
    switch(activeTab) {
      case 'live-reserves':
        return (
          <div>
            <h3 className="mb-4">Real-Time Reserve Status</h3>
            
            {/* Solvency Equation */}
            <div style={{ 
              backgroundColor: '#ffffff', 
              padding: '30px', 
              borderRadius: '8px',
              marginBottom: '30px',
              // border: '2px solid #e5e7eb'
            }}>
              <div className="row text-center">
                <div className="col-md-5">
                  <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '10px' }}>sGHS Supply in Circulation</p>
                  <h2 style={{ fontSize: '36px', fontWeight: 'bold', marginBottom: '5px' }}>450,000,000</h2>
                  <p style={{ fontSize: '12px', color: '#9ca3af' }}>sGHS Tokens</p>
                </div>
                <div className="col-md-2 d-flex align-items-center justify-content-center">
                  <span style={{ fontSize: '32px', fontWeight: 'bold' }}>=</span>
                </div>
                <div className="col-md-5">
                  <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '10px' }}>GHS Reserves Held</p>
                  <h2 style={{ fontSize: '36px', fontWeight: 'bold', marginBottom: '5px' }}>₵450,000,000</h2>
                  <p style={{ fontSize: '12px', color: '#9ca3af' }}>Ghana Cedis</p>
                </div>
              </div>
              <div className="text-center mt-4">
                <div style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  gap: '10px',
                  backgroundColor: '#ffffff',
                  padding: '12px 24px',
                  borderRadius: '6px'
                }}>
                  <span style={{ fontSize: '24px' }}>✓</span>
                  <span style={{ fontWeight: '600', color: '#000000' }}>Reserve Ratio: 100.00%</span>
                  <span style={{ fontWeight: '200', color: '#000000' }}>(Solvency Equation)</span>
                </div>
              </div>
            </div>

            {/* Key Metrics Grid */}
            <div className="row mb-4">
              <div className="col-md-4">
                <div style={{ padding: '20px', backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
                  <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px' }}>LAST UPDATED</p>
                  <p style={{ fontSize: '18px', fontWeight: '600', marginBottom: '0' }}>2 minutes ago</p>
                </div>
              </div>
              <div className="col-md-4">
                <div style={{ padding: '20px', backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
                  <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px' }}>TOTAL MINTED</p>
                  <p style={{ fontSize: '18px', fontWeight: '600', marginBottom: '0' }}>500,000,000 sGHS</p>
                </div>
              </div>
              <div className="col-md-4">
                <div style={{ padding: '20px', backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
                  <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px' }}>TOTAL REDEEMED</p>
                  <p style={{ fontSize: '18px', fontWeight: '600', marginBottom: '0' }}>50,000,000 sGHS</p>
                </div>
              </div>
            </div>

            {/* CTA */}
            <div className="text-center mt-4">
              <button style={{
                backgroundColor: '#000000',
                color: 'white',
                padding: '12px 32px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '16px',
                fontWeight: '600',
                cursor: 'pointer'
              }}>
                View on Blockchain Explorer →
              </button>
            </div>

            {/* Explainer */}
            <div style={{ 
              backgroundColor: '#fef3c7', 
              padding: '20px', 
              borderRadius: '8px',
              marginTop: '30px',
              borderLeft: '4px solid #d4af37'
            }}>
              <p style={{ fontSize: '14px', marginBottom: '0', lineHeight: '1.6' }}>
                <strong>What does this mean?</strong> For every 1 sGHS token you hold, we keep exactly 1 Ghana cedi in secure bank accounts. The numbers above prove this in real-time.
              </p>
            </div>
          </div>
        );

      case 'attestations':
        return (
          <div>
            <h3 className="mb-4">Independent Monthly Attestations</h3>
            
            {/* Latest Attestation Feature Card */}
            <div style={{ 
              backgroundColor: '#ffffff', 
              padding: '30px', 
              borderRadius: '8px',
              marginBottom: '30px',
              // border: '2px solid #000000'
            }}>
              <div className="row align-items-center">
                <div className="col-md-8">
                  <span style={{ 
                    backgroundColor: '#000000', 
                    color: 'white', 
                    padding: '4px 12px', 
                    borderRadius: '4px',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}>
                    LATEST
                  </span>
                  <h4 className="mt-3 mb-2">October 2025 Attestation</h4>
                  <p style={{ color: '#6b7280', marginBottom: '12px' }}>
                    Audited by: KPMG Ghana | Date: October 25, 2025
                  </p>
                  <div style={{ display: 'flex', gap: '20px', marginTop: '15px' }}>
                    <div>
                      <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Reserves Confirmed</p>
                      <p style={{ fontSize: '18px', fontWeight: '600', marginBottom: '0' }}>₵450,000,000</p>
                    </div>
                    <div>
                      <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Tokens Issued</p>
                      <p style={{ fontSize: '18px', fontWeight: '600', marginBottom: '0' }}>450,000,000 sGHS</p>
                    </div>
                    <div>
                      <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Reserve Ratio</p>
                      <p style={{ fontSize: '18px', fontWeight: '600', marginBottom: '0', color: '#000000' }}>100% ✓</p>
                    </div>
                  </div>
                </div>
                <div className="col-md-4 text-center">
                  <button style={{
                    backgroundColor: '#000000',
                    color: 'white',
                    padding: '12px 24px',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    width: '100%'
                  }}>
                    📄 Download PDF
                  </button>
                  <button style={{
                    backgroundColor: 'transparent',
                    color: '#000000',
                    padding: '12px 24px',
                    borderRadius: '6px',
                    border: '1px solid #e5e7eb',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    width: '100%',
                    marginTop: '10px'
                  }}>
                    View on Blockchain
                  </button>
                </div>
              </div>
            </div>

            {/* Historical Attestations */}
            <h5 className="mb-3">Historical Attestations</h5>
            <div className="row">
              {['September 2025', 'August 2025', 'July 2025', 'June 2025'].map((month, idx) => (
                <div className="col-md-3 mb-3" key={idx}>
                  <div style={{ 
                    padding: '20px', 
                    border: '1px solid #e5e7eb', 
                    borderRadius: '8px',
                    textAlign: 'center'
                  }}>
                    {/* <span style={{ fontSize: '24px', marginBottom: '10px', display: 'block' }}>✅</span> */}
                    <p style={{ fontSize: '24px', fontWeight: '600', marginBottom: '8px' }}>{month}</p>
                    <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '12px' }}>100% Verified</p>
                    <button type="button" onClick={() => alert('Coming soon')} style={{ fontSize: '14px', color: '#000000', textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer' }}>
                      Download
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Explainer */}
            <div style={{ 
              backgroundColor: '#fef3c7', 
              padding: '20px', 
              borderRadius: '8px',
              marginTop: '30px',
              borderLeft: '4px solid #d4af37'
            }}>
              <p style={{ fontSize: '14px', marginBottom: '0', lineHeight: '1.6' }}>
                <strong>What's an attestation?</strong> Every month, a professional accounting firm checks our bank accounts to confirm we have all the cedis we say we have. They sign an official report that you can download and read yourself.
              </p>
            </div>
          </div>
        );

      case 'breakdown':
        return (
          <div>
            <h3 className="mb-4">Reserve Composition</h3>
            
            {/* Pie Chart Placeholder & Table */}
            <div className="row mb-4">
              <div className="col-12 col-md-6 mb-4 mb-md-0">
                <ResponsiveContainer width="100%" height={350}>
                  <PieChart>
                    <Pie
                      data={reserveData}
                      cx="50%"
                      cy="50%"
                      outerRadius={140}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {reserveData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => `₵${value.toLocaleString()}`}
                      contentStyle={{ 
                        backgroundColor: '#ffffff', 
                        border: 'none', 
                        borderRadius: '8px',
                        color: '#ffffff'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="col-12 col-md-6">
                <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '300px' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                      <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', color: '#6b7280' }}>ASSET TYPE</th>
                      <th style={{ padding: '12px', textAlign: 'right', fontSize: '12px', color: '#6b7280' }}>AMOUNT</th>
                      <th style={{ padding: '12px', textAlign: 'right', fontSize: '12px', color: '#6b7280' }}>%</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td style={{ padding: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: '12px', height: '12px', backgroundColor: '#000000', borderRadius: '2px' }}></div>
                          <span style={{ fontWeight: '600' }}>Cash Deposits (GHS)</span>
                        </div>
                      </td>
                      <td style={{ padding: '16px', textAlign: 'right', fontWeight: '600' }}>₵337,500,000</td>
                      <td style={{ padding: '16px', textAlign: 'right', fontWeight: '600' }}>75%</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td style={{ padding: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: '12px', height: '12px', backgroundColor: '#ffffff', borderRadius: '2px' }}></div>
                          <span style={{ fontWeight: '600' }}>GoG T-Bills (Short-term)</span>
                        </div>
                      </td>
                      <td style={{ padding: '16px', textAlign: 'right', fontWeight: '600' }}>₵112,500,000</td>
                      <td style={{ padding: '16px', textAlign: 'right', fontWeight: '600' }}>25%</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '16px', fontWeight: 'bold' }}>TOTAL RESERVES</td>
                      <td style={{ padding: '16px', textAlign: 'right', fontWeight: 'bold' }}>₵450,000,000</td>
                      <td style={{ padding: '16px', textAlign: 'right', fontWeight: 'bold' }}>100%</td>
                    </tr>
                  </tbody>
                </table>
                </div>
              </div>
            </div>

            {/* Custodian Banks */}
            <h5 className="mb-3">Custodian Locations</h5>
            <div style={{ 
              marginBottom: '30px',
              borderRadius: '8px',
              overflow: 'hidden'
            }}>
              <iframe 
                src="https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d7940.570495206214!2d-0.1656647999999772!3d5.671836400000004!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1sen!2sgh!4v1761512999803!5m2!1sen!2sgh" 
                width="100%" 
                height="450" 
                style={{ border: 0 }} 
                allowFullScreen 
                loading="lazy" 
                referrerPolicy="no-referrer-when-downgrade"
                title="Custodian Bank Locations in Ghana"
              ></iframe>
            </div>

            {/* Helper Text */}
            <div style={{ 
              backgroundColor: '#f9fafb', 
              padding: '20px', 
              borderRadius: '8px',
              marginBottom: '20px'
            }}>
              <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '0', lineHeight: '1.6' }}>
                <strong style={{ color: '#000000' }}>About Custodian Locations:</strong> sGHS reserves are impeccably maintained at regulated financial institutions throughout Ghana. Our custodian banks are licensed by the Bank of Ghana (BoG) and operate under strict supervision, ensuring your sGHS tokens are backed by segregated, secure, and bankruptcy-remote Ghana cedi reserves. All reserves undergo regular independent audits to verify 1:1 backing and comply with regulatory requirements.
              </p>
            </div>

            {/* Explainer */}
            <div style={{ 
              backgroundColor: '#fef3c7', 
              padding: '20px', 
              borderRadius: '8px',
              borderLeft: '4px solid #d4af37'
            }}>
              <p style={{ fontSize: '14px', marginBottom: '8px', lineHeight: '1.6' }}>
                <strong>Why Government Securities?</strong>
              </p>
              <p style={{ fontSize: '14px', marginBottom: '0', lineHeight: '1.6' }}>
                We keep some reserves in short-term Ghana Government Treasury Bills—the safest investment in the country. These can be turned back into cash within days if many people want to withdraw at once, ensuring we can always honor redemptions quickly.
              </p>
            </div>
          </div>
        );

      case 'redemption':
        return (
          <div>
            <h3 className="mb-4">Redemption Performance</h3>
            
            {/* Key Metrics Cards */}
            <div className="row mb-4">
              <div className="col-md-3">
                <div style={{ 
                  padding: '24px', 
                  backgroundColor: '#ffffff', 
                  // border: '2px solid #000000',
                  borderRadius: '8px',
                  textAlign: 'center'
                }}>
                  {/* <div style={{ fontSize: '36px', marginBottom: '10px' }}>⏱️</div> */}
                  <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px' }}>AVG PROCESSING TIME</p>
                  <h3 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '0', color: '#000000' }}>15min</h3>
                </div>
              </div>
              <div className="col-md-3">
                <div style={{ 
                  padding: '24px', 
                  backgroundColor: '#ffffff', 
                  // border: '2px solid #000000',
                  borderRadius: '8px',
                  textAlign: 'center'
                }}>
                  {/* <div style={{ fontSize: '36px', marginBottom: '10px' }}>📊</div> */}
                  <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px' }}>LIFETIME REDEMPTIONS</p>
                  <h3 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '0', color: '#000000' }}>₵125M</h3>
                </div>
              </div>
              <div className="col-md-3">
                <div style={{ 
                  padding: '24px', 
                  backgroundColor: '#ffffff', 
                  // border: '2px solid #000000',
                  borderRadius: '8px',
                  textAlign: 'center'
                }}>
                  {/* <div style={{ fontSize: '36px', marginBottom: '10px' }}>🏆</div> */}
                  <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px' }}>LARGEST REDEMPTION</p>
                  <h3 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '0', color: '#000000' }}>₵5M</h3>
                </div>
              </div>
              <div className="col-md-3">
                <div style={{ 
                  padding: '24px', 
                  backgroundColor: '#ffffff', 
                  // border: '2px solid #000000',
                  borderRadius: '8px',
                  textAlign: 'center'
                }}>
                  {/* <div style={{ fontSize: '36px', marginBottom: '10px' }}>💧</div> */}
                  <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px' }}>LIQUIDITY BUFFER</p>
                  <h3 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '0', color: '#000000' }}>₵50M</h3>
                </div>
              </div>
            </div>

            {/* Success Rate Banner */}
            <div style={{ 
              backgroundColor: '#ffffff', 
              padding: '30px', 
              borderRadius: '8px',
              textAlign: 'center',
              marginBottom: '30px',
              // border: '2px solid #000000'
            }}>
              <h2 style={{ fontSize: '48px', fontWeight: 'bold', marginBottom: '10px', color: '#000000' }}>100%</h2>
              <p style={{ fontSize: '18px', fontWeight: '600', marginBottom: '5px' }}>Successful Redemptions</p>
              <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '0' }}>Every redemption processed on time, every time</p>
            </div>

            {/* Chart */}
            <h5 className="mb-3">Redemption Volume Over Time</h5>
            <div style={{ marginBottom: '30px' }}>
              <ResponsiveContainer width="100%" height={350}>
                <LineChart data={redemptionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis 
                    dataKey="month" 
                    stroke="#6b7280"
                    style={{ fontSize: '12px' }}
                  />
                  <YAxis 
                    stroke="#6b7280"
                    style={{ fontSize: '12px' }}
                    tickFormatter={(value) => `₵${(value / 1000000).toFixed(1)}M`}
                  />
                  <Tooltip 
                    formatter={(value: number) => `₵${value.toLocaleString()}`}
                    contentStyle={{ 
                      backgroundColor: '#ffffff', 
                      border: 'none', 
                      borderRadius: '8px',
                      color: '#000000'
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="volume" 
                    stroke="#000000" 
                    strokeWidth={3}
                    dot={{ fill: '#000000', r: 4 }}
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Explainer */}
            <div style={{ 
              backgroundColor: '#fef3c7', 
              padding: '20px', 
              borderRadius: '8px',
              borderLeft: '4px solid #d4af37'
            }}>
              <p style={{ fontSize: '14px', marginBottom: '0', lineHeight: '1.6' }}>
                <strong>What does this mean?</strong> These numbers show how quickly we can return your cedis when you want to redeem sGHS. We keep extra cash ready (liquidity buffer) so most redemptions happen within hours, not days.
              </p>
            </div>
          </div>
        );

      case 'regulatory':
        return (
          <div>
            <h3 className="mb-4">Regulatory Status & Governance</h3>
            
            {/* Licensing Timeline */}
            <div style={{ 
              backgroundColor: '#ffffff', 
              padding: '30px', 
              borderRadius: '8px',
              marginBottom: '30px',
              // border: '1px solid #000000'
            }}>
              <h5 className="mb-4">Bank of Ghana Engagement Timeline</h5>
              <div style={{ position: 'relative', paddingLeft: '30px' }}>
                {[
                  { date: '2025 Q4', status: 'Application Submitted', completed: false },
                  { date: '2026 Q1', status: 'Regulatory Sandbox Approval', completed: false },
                  { date: '2026 Q2', status: 'Full Licensing Under Review', completed: false },
                  { date: '2026 Q3', status: 'Monthly Reporting to BoG', completed: false }
                ].map((item, idx) => (
                  <div key={idx} style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
                    <div style={{ 
                      width: '20px', 
                      height: '20px', 
                      borderRadius: '50%', 
                      backgroundColor: item.completed ? '#000000' : '#e5e7eb',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      {item.completed && <span style={{ color: 'white', fontSize: '12px' }}>✓</span>}
                    </div>
                    <div>
                      <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '2px' }}>{item.date}</p>
                      <p style={{ fontSize: '18px', fontWeight: '600', marginBottom: '0' }}>{item.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Compliance Standards */}
            <div className="row mb-4">
              <div className="col-md-6">
                <h5 className="mb-3">Compliance Standards</h5>
                <div style={{ 
                  padding: '20px', 
                  border: '1px solid #e5e7eb', 
                  borderRadius: '8px'
                }}>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                    <li style={{ padding: '10px 0', borderBottom: '1px solid #000000' }}>
                      {/* <span style={{ marginRight: '10px' }}>✅</span> */}
                      <strong>FATF-Aligned AML/CFT</strong>
                    </li>
                    <li style={{ padding: '10px 0', borderBottom: '1px solid #000000' }}>
                      {/* <span style={{ marginRight: '10px' }}>✅</span> */}
                      <strong>Ghana AML Act 1044 (2020)</strong>
                    </li>
                    <li style={{ padding: '10px 0', borderBottom: '1px solid #000000' }}>
                      {/* <span style={{ marginRight: '10px' }}>✅</span> */}
                      <strong>KYC/B Verification</strong>
                    </li>
                    <li style={{ padding: '10px 0', borderBottom: '1px solid #000000' }}>
                      {/* <span style={{ marginRight: '10px' }}>✅</span> */}
                      <strong>Transaction Monitoring</strong>
                    </li>
                    <li style={{ padding: '10px 0' }}>
                      {/* <span style={{ marginRight: '10px' }}>✅</span> */}
                      <strong>OFAC Sanctions Screening</strong>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="col-md-6">
                <h5 className="mb-3">Governance Framework</h5>
                <div style={{ 
                  padding: '20px', 
                  // border: '1px solid #000000', 
                  borderRadius: '8px'
                }}>
                  <div style={{ marginBottom: '20px' }}>
                    <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '5px' }}>MULTISIG STRUCTURE</p>
                    <p style={{ fontSize: '18px', fontWeight: '600', marginBottom: '0' }}>3 of 5 Signatories Required</p>
                  </div>
                  <div style={{ marginBottom: '20px' }}>
                    <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '5px' }}>RESERVE CUSTODY</p>
                    <p style={{ fontSize: '18px', fontWeight: '600', marginBottom: '0' }}>Segregated Bank Accounts</p>
                  </div>
                  <div>
                    <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '5px' }}>AUDIT FREQUENCY</p>
                    <p style={{ fontSize: '18px', fontWeight: '600', marginBottom: '0' }}>Monthly + Quarterly</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Badge */}
            <div style={{ 
              backgroundColor: '#fef3c7', 
              padding: '30px', 
              borderRadius: '8px',
              textAlign: 'center',
              border: '2px solid #d4af37'
            }}>
              <div style={{ fontSize: '48px', marginBottom: '15px' }}>🇬🇭</div>
              <h4 style={{ marginBottom: '10px' }}>Ghana's First Regulated Stablecoin Initiative</h4>
              <p style={{ color: '#000000', marginBottom: '0' }}>Operating in alignment with Bank of Ghana guidelines and supervision</p>
            </div>

            {/* Documents */}
            <div className="mt-4">
              <h5 className="mb-3">Policy Documents</h5>
              <div className="row">
                {[
                  { title: 'Reserve Policy', icon: '📋' },
                  { title: 'Governance Charter', icon: '⚖️' },
                  { title: 'AML/CFT Policy', icon: '🛡️' },
                  { title: 'Terms & Conditions', icon: '📄' }
                ].map((doc, idx) => (
                  <div className="col-md-3 mb-3" key={idx}>
                    <div style={{ 
                      padding: '20px', 
                      border: '1px solid #e5e7eb', 
                      borderRadius: '8px',
                      textAlign: 'center',
                      cursor: 'pointer'
                    }}>
                      <div style={{ fontSize: '40px', marginBottom: '10px' }}>{doc.icon}</div>
                      <p style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px' }}>{doc.title}</p>
                      <a href="#" style={{ fontSize: '14px', color: '#000000', textDecoration: 'underline' }}>
                        Download PDF
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'verify':
        return (
          <div>
            <h3 className="mb-4">Verify Reserves Yourself</h3>
            
            {/* 3-Step Guide */}
            <div className="row mb-4">
              <div className="col-md-4">
                <div style={{ 
                  padding: '30px', 
                  backgroundColor: '#ffffff', 
                  borderRadius: '8px',
                  textAlign: 'center',
                  height: '100%'
                }}>
                  <div style={{ 
                    width: '50px', 
                    height: '50px', 
                    borderRadius: '50%', 
                    backgroundColor: '#000000', 
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '24px',
                    fontWeight: 'bold',
                    margin: '0 auto 20px'
                  }}>
                    1
                  </div>
                  <h5 style={{ marginBottom: '15px' }}>Check the Blockchain</h5>
                  <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '20px' }}>
                    View the smart contract to see exactly how many sGHS tokens exist right now
                  </p>
                  <button style={{
                    backgroundColor: '#000000',
                    color: 'white',
                    padding: '10px 20px',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    width: '100%'
                  }}>
                    View Contract
                  </button>
                </div>
              </div>
              <div className="col-md-4">
                <div style={{ 
                  padding: '30px', 
                  backgroundColor: '#ffffff', 
                  borderRadius: '8px',
                  textAlign: 'center',
                  height: '100%'
                }}>
                  <div style={{ 
                    width: '50px', 
                    height: '50px', 
                    borderRadius: '50%', 
                    backgroundColor: '#000000', 
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '24px',
                    fontWeight: 'bold',
                    margin: '0 auto 20px'
                  }}>
                    2
                  </div>
                  <h5 style={{ marginBottom: '15px' }}>Compare to Reserves</h5>
                  <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '20px' }}>
                    Check that our bank balance matches the token supply
                  </p>
                  <button style={{
                    backgroundColor: '#000000',
                    color: 'white',
                    padding: '10px 20px',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    width: '100%'
                  }}>
                    Latest Attestation
                  </button>
                </div>
              </div>
              <div className="col-md-4">
                <div style={{ 
                  padding: '30px', 
                  backgroundColor: '#ffffff', 
                  borderRadius: '8px',
                  textAlign: 'center',
                  height: '100%'
                }}>
                  <div style={{ 
                    width: '50px', 
                    height: '50px', 
                    borderRadius: '50%', 
                    backgroundColor: '#000000', 
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '24px',
                    fontWeight: 'bold',
                    margin: '0 auto 20px'
                  }}>
                    3
                  </div>
                  <h5 style={{ marginBottom: '15px' }}>Confirm Match</h5>
                  <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '20px' }}>
                    Ensure that the total token supply exactly matches the available reserves in our accounts.
                  </p>
                  <div style={{
                    backgroundColor: '#ffffff',
                    color: '#000000',
                    padding: '10px 20px',
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontWeight: '600',
                    border: '1px solid #000000'
                  }}>
                    ✓ Verified
                  </div>
                </div>
              </div>
            </div>

            {/* Smart Contract Info */}
            <div style={{ 
              backgroundColor: '#ffffff', 
              padding: '30px', 
              borderRadius: '8px',
              marginBottom: '30px',
              border: '1px solid #e5e7eb'
            }}>
              <h5 className="mb-3">Smart Contract Details</h5>
              <div className="row">
                <div className="col-md-8">
                  <div style={{ marginBottom: '15px' }}>
                    <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '5px' }}>CONTRACT ADDRESS</p>
                    <code style={{ 
                      fontSize: '14px', 
                      backgroundColor: '#ffffff', 
                      padding: '8px 12px',
                      borderRadius: '4px',
                      display: 'block',
                      border: '1px solid #e5e7eb'
                    }}>
                      0x1234...5678 (Coming Soon)
                    </code>
                  </div>
                  <div style={{ marginBottom: '15px' }}>
                    <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '5px' }}>BLOCKCHAIN</p>
                    <p style={{ fontSize: '14px', fontWeight: '600', marginBottom: '0' }}>Ethereum (ERC-20)</p>
                  </div>
                  <div>
                    <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '5px' }}>TOKEN STANDARD</p>
                    <p style={{ fontSize: '14px', fontWeight: '600', marginBottom: '0' }}>ERC-20 Compatible</p>
                  </div>
                </div>
                <div className="col-md-4 text-center">
                  <div style={{ 
                    padding: '20px', 
                    backgroundColor: '#ffffff',
                    borderRadius: '8px',
                    border: '2px dashed #e5e7eb'
                  }}>
                    {/* <div style={{ fontSize: '80px', marginBottom: '10px' }}>📱</div> */}
                    <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '0' }}>
                      Scan QR Code to View on Explorer
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* USSD Feature */}
            <div style={{ 
              backgroundColor: '#ffffff', 
              padding: '30px', 
              borderRadius: '8px',
              marginBottom: '30px',
              // border: '2px solid #000000'
            }}>
              <div className="row align-items-center">
                <div className="col-md-8">
                  <h5 className="mb-3">📱 No Smartphone? No Problem!</h5>
                  <p style={{ fontSize: '14px', marginBottom: '15px' }}>
                    Verify reserves via SMS using any mobile phone - no internet required.
                  </p>
                  <div style={{ 
                    backgroundColor: '#ffffff', 
                    padding: '15px 20px', 
                    borderRadius: '6px',
                    display: 'inline-block',
                    border: '1px solid #000000'
                  }}>
                    <p style={{ fontSize: '12px', color: '#6b7280', marginBottom: '5px' }}>DIAL THIS CODE</p>
                    <p style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '0', fontFamily: 'monospace' }}>
                      *920*100#
                    </p>
                  </div>
                </div>
                <div className="col-md-4 text-center">
                  <div style={{ fontSize: '80px', marginBottom: '40px' }}>📞</div>
                  <p style={{ fontSize: '16px', color: '#000000', marginBottom: '0' }}>
                    Works on all networks
                  </p>
                </div>
              </div>
            </div>

            {/* Recent On-Chain Activity */}
            {/* <h5 className="mb-3">Recent On-Chain Activity</h5>
            <div style={{ 
              border: '1px solid #000000', 
              borderRadius: '8px',
              overflow: 'hidden',
              marginBottom: '30px'
            }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ backgroundColor: '#ffffff' }}>
                  <tr>
                    <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', color: '#6b7280', fontWeight: '600' }}>
                      TYPE
                    </th>
                    <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', color: '#6b7280', fontWeight: '600' }}>
                      AMOUNT
                    </th>
                    <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', color: '#6b7280', fontWeight: '600' }}>
                      TIME
                    </th>
                    <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', color: '#6b7280', fontWeight: '600' }}>
                      TX HASH
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { type: 'Mint', amount: '10,000 sGHS', time: '2 mins ago', hash: '0xabc...123' },
                    { type: 'Burn', amount: '5,000 sGHS', time: '15 mins ago', hash: '0xdef...456' },
                    { type: 'Mint', amount: '25,000 sGHS', time: '1 hour ago', hash: '0xghi...789' }
                  ].map((tx, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '16px' }}>
                        <span style={{ 
                          backgroundColor: tx.type === 'Mint' ? '#000000' : '#fee2e2',
                          color: tx.type === 'Mint' ? '#ffffff' : '#dc2626',
                          padding: '4px 8px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          fontWeight: '600'
                        }}>
                          {tx.type}
                        </span>
                      </td>
                      <td style={{ padding: '16px', fontWeight: '600' }}>{tx.amount}</td>
                      <td style={{ padding: '16px', color: '#6b7280', fontSize: '14px' }}>{tx.time}</td>
                      <td style={{ padding: '16px' }}>
                        <code style={{ fontSize: '12px', color: '#000000' }}>{tx.hash}</code>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div> */}

            {/* GitHub Link */}
            <div style={{ 
              backgroundColor: '#f9fafb', 
              padding: '25px', 
              borderRadius: '8px',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '48px', marginBottom: '15px' }}>💻</div>
              <h5 className="mb-3">For Developers</h5>
              <p style={{ fontSize: '16px', color: '#000000', marginBottom: '20px' }}>
                Access our open-source verification scripts, API endpoints, and smart contract code on GitHub. Explore how we ensure transparency, security, and 1:1 reserve backing through automated verification and auditable smart contracts.
              </p>
              <button style={{
                backgroundColor: '#000000',
                color: 'white',
                padding: '12px 32px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer'
              }}>
                View on GitHub →
              </button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="azzle-section-padding" style={{ paddingTop: 'clamp(40px, 8vw, 120px)', paddingBottom: 'clamp(40px, 8vw, 80px)' }}>
      <div className="container" style={{ paddingLeft: 'clamp(15px, 4vw, 15px)', paddingRight: 'clamp(15px, 4vw, 15px)' }}>
      <div className="row align-items-center mb-4 mb-lg-60">
          {/* Left Column - Title & Text */}
          <div className="col-12 col-lg-5" data-aos="fade-right" data-aos-delay="300">
            <h1 className="mb-3" style={{ fontSize: 'clamp(2.5rem, 8vw, 6.5rem)', fontWeight: 'bold' }}>Transparency</h1>
            <p className="mb-0">
              All sGHS tokens are pegged at 1-to-1 with a matching Ghana cedi and are identified by Ghana Cedi reserves. Information about sGHS Tokens in circulation is typically published daily. The sGHS issuer's assets exceed its liabilities.
            </p>
          </div>

          {/* Spacer Column */}
          <div className="d-none d-lg-block col-lg-1"></div>

          {/* Right Column - Metrics Card */}
          <div className="col-12 col-lg-6 mt-4 mt-lg-0" data-aos="fade-left" data-aos-delay="500">
            <div className="azzle-pricing-wrap" style={{ position: 'relative' }}>
              {/* Real-time Indicator */}
              <div style={{
                position: 'absolute',
                top: '20px',
                right: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <div style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  backgroundColor: '#000000',
                  animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
                }}></div>
                {/* <span style={{ fontSize: '12px', color: '#16a34a' }}>Live</span> */}
              </div>
              <style jsx>{`
                @keyframes pulse {
                  0%, 100% {
                    opacity: 1;
                    transform: scale(1);
                  }
                  50% {
                    opacity: .5;
                    transform: scale(1.2);
                  }
                }
              `}</style>
              <div className="azzle-pricing-header">
                <h3>sGHS in Circulation</h3>
                <p>Net circulation</p>
              </div>
              <div className="azzle-pricing-price">
                <h2>₵5,000,000.00</h2>
              </div>
              {/* <div className="azzle-pricing-body">
                <p>Coming Soon - Reserve data will be displayed here</p>
              </div> */}
            </div>
          </div>
        </div>

        {/* Tabs Row */}
        <div className="row mb-4 mb-lg-60" data-aos="fade-up" data-aos-delay="500">
          <div className="col-12">
            <div style={{ 
              overflowX: 'auto', 
              WebkitOverflowScrolling: 'touch',
              msOverflowStyle: '-ms-autohiding-scrollbar'
            }}>
              <ul className="nav nav-pills" style={{ 
                gap: '10px', 
                flexWrap: 'nowrap',
                minWidth: 'max-content'
              }}>
                {tabs.map((tab) => (
                  <li className="nav-item" key={tab.id}>
                    <button
                      className={`nav-link ${activeTab === tab.id ? 'active' : ''}`}
                      onClick={() => setActiveTab(tab.id)}
                      type="button"
                      style={{
                        backgroundColor: activeTab === tab.id ? '#000000' : 'transparent',
                        border: activeTab === tab.id ? 'none' : '1px solid #e5e7eb',
                        color: activeTab === tab.id ? 'white' : '#6b7280',
                        padding: '12px 24px',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        whiteSpace: 'nowrap',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                      onMouseEnter={(e) => {
                        if (activeTab !== tab.id) {
                          e.currentTarget.style.borderColor = '#d1d5db';
                          e.currentTarget.style.backgroundColor = '#f9fafb';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (activeTab !== tab.id) {
                          e.currentTarget.style.borderColor = '#e5e7eb';
                          e.currentTarget.style.backgroundColor = 'transparent';
                        }
                      }}
                    >
                      <span>{tab.icon}</span>
                      <span>{tab.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Big Card Row */}
        <div className="row" data-aos="fade-up" data-aos-delay="700" style={{ marginTop: 'clamp(20px, 5vw, 50px)' }}>
          <div className="col-12">
            <div className="azzle-pricing-wrap" style={{ padding: 'clamp(20px, 5vw, 60px)', minHeight: 'clamp(300px, 40vh, 400px)' }}>
              {renderTabContent()}
            </div>
          </div>
        </div>

        {/* Transparency Pledge - Bottom Section */}
        {/* <div className="row mt-60" data-aos="fade-up" data-aos-delay="800">
          <div className="col-12">
            <div style={{ 
              backgroundColor: '#fef3c7', 
              padding: '50px', 
              borderRadius: '12px',
              border: '3px solid #d4af37',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '48px', marginBottom: '20px' }}>🇬🇭</div>
              <h3 style={{ marginBottom: '30px', fontWeight: 'bold' }}>The sGHS Transparency Pledge</h3>
              <div className="row" style={{ maxWidth: '900px', margin: '0 auto' }}>
                <div className="col-md-6 mb-3">
                  <p style={{ fontSize: '14px', textAlign: 'left', marginBottom: '0' }}>
                    <span style={{ marginRight: '10px', fontSize: '18px' }}>🤝</span>
                    We will publish reserve attestations every month, without fail
                  </p>
                </div>
                <div className="col-md-6 mb-3">
                  <p style={{ fontSize: '14px', textAlign: 'left', marginBottom: '0' }}>
                    <span style={{ marginRight: '10px', fontSize: '18px' }}>🔓</span>
                    We will never hide information that affects your trust
                  </p>
                </div>
                <div className="col-md-6 mb-3">
                  <p style={{ fontSize: '14px', textAlign: 'left', marginBottom: '0' }}>
                    <span style={{ marginRight: '10px', fontSize: '18px' }}>🇬🇭</span>
                    We will keep reserves in Ghana, always
                  </p>
                </div>
                <div className="col-md-6 mb-3">
                  <p style={{ fontSize: '14px', textAlign: 'left', marginBottom: '0' }}>
                    <span style={{ marginRight: '10px', fontSize: '18px' }}>📱</span>
                    We will answer your questions within 24 hours
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div> */}
      </div>
    </div>
  );
}