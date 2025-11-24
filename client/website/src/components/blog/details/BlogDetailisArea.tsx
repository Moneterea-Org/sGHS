import Link from "next/link";



export default function BlogDetailisArea() {
  return (
    <div className="section azzle-section-padding6">
      <div className="container">
        <div className="row">
          <div className="col-lg-8 offset-lg-2" data-aos="fade-up" data-aos-delay="900">
            <div className="mb-4">
              <Link className="text-muted d-inline-flex align-items-center text-decoration-none" href="/blog" style={{ fontSize: '14px', fontWeight: '500' }}>
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: '8px' }}>
                  <title>Back</title>
                  <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Back to Blog
              </Link>
            </div>
            <div className="post-thumbnail post-thumbnail-details">
              <img src="/assets/images/blog/bd1.jpg" alt="" />
            </div>
            <div className="single-post-content-wrap">
              <div className="post-meta">
                <div className="post-category">
                  <a href="#">Regulatory</a>
                </div>
                <div className="post-date">
                  January 15, 2025
                </div>
              </div>
              <div className="entry-content">
                <h3>Understanding sGHS Regulatory Compliance with Bank of Ghana: A Comprehensive Guide</h3>
                <p>sGHS operates under strict regulatory compliance with the Bank of Ghana (BoG) and international AML/CTF standards. This comprehensive guide explores how sGHS maintains regulatory alignment while providing innovative digital currency solutions for Ghana's economy.</p>

                <span>1. Bank of Ghana (BoG) Compliance Framework</span>
                <p>sGHS operates within the legal frameworks established by the Bank of Ghana, seeking licensing and undergoing supervision to become a trusted component of Ghana's financial system. Our proactive approach ensures alignment with BoG guidelines for Electronic Money Issuers (EMIs).</p>

                <span>2. AML/KYC Compliance Infrastructure</span>
                <p>sGHS integrates robust Know-Your-Customer (KYC) onboarding and Anti-Money Laundering/Countering the Financing of Terrorism (AML/CFT) safeguards in line with Ghana's existing financial regulations and forthcoming Virtual Asset Service Provider (VASP) framework.</p>

                <span>3. Reserve Management & Segregation</span>
                <p>Each sGHS token is backed 1:1 with Ghana cedi reserves held in segregated accounts at licensed Ghanaian financial institutions. Reserves consist solely of cash and short-term Government of Ghana securities, ensuring high liquidity and zero exposure to speculative assets.</p>

                <div className="post-thumbnail post-thumbnail-details">
                  <img src="/assets/images/blog/bd2.jpg" alt="" />
                </div>

                <span>Key Compliance Features</span>
                <ul className="azzle-blog-details-list">
                  <li>100% backed by Ghana cedi reserves in segregated accounts</li>
                  <li>Independent audits and transparent reporting</li>
                  <li>Multisignature governance prevents unilateral control</li>
                  <li>Real-time transaction monitoring and AML screening</li>
                  <li>Monthly reserve attestations by third-party auditors</li>
                </ul>
                <p>sGHS represents a simple but powerful idea: a fully backed, fully compliant, and fully transparent digital form of the Ghana cedi. By anchoring every token to cash and government securities, governed under Ghanaian law, sGHS ensures that trust in the cedi carries seamlessly into the digital economy.</p>
              </div>
            </div>
          </div>
        </div>
        
        {/* Latest Posts Section */}
        <div className=" post-tag-wrap row" style={{ marginTop: '120px' }}>
          <div className="col-12">
            <h3 style={{ fontWeight: 'bold', textAlign: 'left', marginBottom: '20px', fontSize: '48px' }}>Latest Post</h3>
                    </div>
                  </div>
        <div className="row">
          <div className="col-xl-4 col-lg-6 col-md-6">
            <div className="single-post-item" data-aos="fade-up" data-aos-delay="500">
              <div className="post-thumbnail">
                <img src="/assets/images/blog/blog1.png" alt="" />
              </div>
              <div className="post-content">
                <div className="post-meta">
                  <div className="post-category">
                    <a href="#">Technology</a>
                  </div>
                  <div className="post-date">
                    January 12, 2025
                  </div>
                </div>
                <Link href="/blog/sghs-smart-contract-architecture">
                  <h3 className="entry-title">
                    sGHS Smart Contract Architecture & Security Measures
                  </h3>
                </Link>
                <p>Explore the technical architecture of sGHS smart contracts, including multisignature governance and emergency controls...</p>
                        </div>
                        </div>
                      </div>
          <div className="col-xl-4 col-lg-6 col-md-6">
            <div className="single-post-item" data-aos="fade-up" data-aos-delay="700">
              <div className="post-thumbnail">
                <img src="/assets/images/blog/blog2.png" alt="" />
              </div>
              <div className="post-content">
                <div className="post-meta">
                  <div className="post-category">
                    <a href="#">Finance</a>
                        </div>
                  <div className="post-date">
                    January 10, 2025
                        </div>
                      </div>
                <Link href="/blog/sghs-reserve-management-model">
                  <h3 className="entry-title">
                    How sGHS Reserve Management Ensures 1:1 Backing
                  </h3>
                </Link>
                <p>Discover how sGHS maintains 1:1 backing through segregated Ghana cedi reserves and short-term government securities...</p>
                        </div>
                        </div>
                      </div>
          <div className="col-xl-4 col-lg-6 col-md-6">
            <div className="single-post-item" data-aos="fade-up" data-aos-delay="900">
              <div className="post-thumbnail">
                <img src="/assets/images/blog/blog3.png" alt="" />
                </div>
              <div className="post-content">
                <div className="post-meta">
                  <div className="post-category">
                    <a href="#">Use Cases</a>
                        </div>
                  <div className="post-date">
                    January 8, 2025
                        </div>
                      </div>
                <Link href="/blog/sghs-use-cases-ghana-economy">
                  <h3 className="entry-title">
                    sGHS Use Cases: Empowering Ghana's Digital Economy
                  </h3>
                </Link>
                <p>Explore how sGHS enables fast, low-cost remittances, cross-border trade settlement, and programmable payments...</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
