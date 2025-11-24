import Link from "next/link";



export default function BlogArea() {
  return (
    <div className="section azzle-section-padding6">
      <div className="container">
        <div className="row">
          <div className="col-lg-8">
            <div className="row">
              <div className="col-xl-6">
                <div className="single-post-item" data-aos="fade-up" data-aos-delay="500">
                  <div className="post-thumbnail">
                    <img src="/assets/images/blog/blog1.png" alt="" />
                  </div>
                  <div className="post-content">
                    <div className="post-meta">
                      <div className="post-category">
                        <a href="#">Regulatory</a>
                      </div>
                      <div className="post-date">
                        January 15, 2025
                      </div>
                    </div>
                    <Link href="/blog/sghs-regulatory-compliance-guide">
                      <h3 className="entry-title">
                        Understanding sGHS Regulatory Compliance with Bank of Ghana
                      </h3>
                    </Link>
                    <p>Learn how sGHS operates under strict regulatory compliance with the Bank of Ghana (BoG) and international AML/CTF standards...</p>
                  </div>
                </div>
              </div>
              <div className="col-xl-6">
                <div className="single-post-item" data-aos="fade-up" data-aos-delay="600">
                  <div className="post-thumbnail">
                    <img src="/assets/images/blog/blog2.png" alt="" />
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
              <div className="col-xl-6">
                <div className="single-post-item" data-aos="fade-up" data-aos-delay="700">
                  <div className="post-thumbnail">
                    <img src="/assets/images/blog/blog3.png" alt="" />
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
              <div className="col-xl-6">
                <div className="single-post-item" data-aos="fade-up" data-aos-delay="800">
                  <div className="post-thumbnail">
                    <img src="/assets/images/blog/blog8.png" alt="" />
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
              <div className="col-xl-6">
                <div className="single-post-item" data-aos="fade-up" data-aos-delay="900">
                  <div className="post-thumbnail">
                    <img src="/assets/images/blog/blog9.png" alt="" />
                  </div>
                  <div className="post-content">
                    <div className="post-meta">
                      <div className="post-category">
                        <a href="#">Transparency</a>
                      </div>
                      <div className="post-date">
                        January 5, 2025
                      </div>
                    </div>
                    <Link href="/blog/sghs-transparency-audit-process">
                      <h3 className="entry-title">
                        sGHS Transparency: Monthly Audits & Proof of Reserves
                      </h3>
                    </Link>
                    <p>Learn about sGHS's "glass box" approach with monthly reserve attestations and independent third-party audits...</p>
                  </div>
                </div>
              </div>
              <div className="col-xl-6">
                <div className="single-post-item" data-aos="fade-up" data-aos-delay="1000">
                  <div className="post-thumbnail">
                    <img src="/assets/images/blog/blog10.png" alt="" />
                  </div>
                  <div className="post-content">
                    <div className="post-meta">
                      <div className="post-category">
                        <a href="#">Integration</a>
                      </div>
                      <div className="post-date">
                        January 3, 2025
                      </div>
                    </div>
                    <Link href="/blog/sghs-integration-mobile-money-banking">
                      <h3 className="entry-title">
                        Integrating sGHS with Mobile Money & Banking Systems
                      </h3>
                    </Link>
                    <p>Discover how sGHS complements existing mobile money and banking networks while providing programmable currency capabilities...</p>
                  </div>
                </div>
              </div>
            </div>

            {/* <!-- navigation --> */}
            <div className="azzle-navigation">
              <nav className="navigation pagination" aria-label="Posts">
                <div className="nav-links">
                  <span aria-current="page" className="page-numbers current">1</span>
                  <a className="page-numbers" href="#">2</a>
                  <a className="page-numbers" href="#">3</a>
                  <a className="next page-numbers" href="#">
                    <img src="/assets/images/blog/angle.png" alt="" />
                  </a>
                </div>
              </nav>
            </div>
          </div>
          <div className="col-lg-4">
            <div className="right-sidebar" data-aos="fade-up" data-aos-delay="500">
              <div className="widget">
                <div className="wp-block-search__inside-wrapper">
                  <input type="search" placeholder="Type keyword here" className="wp-block-search__input" />
                  <button id="wp-block-search__button" type="submit">
                    <img src="/assets/images/blog/search.png" alt="" />
                  </button>
                </div>
              </div>
              <div className="widget">
                <h3 className="wp-block-heading">Categories:</h3>
                <ul>
                  <li><a href="#">Regulatory</a></li>
                  <li><a href="#">Technology</a></li>
                  <li><a href="#">Finance</a></li>
                  <li><a href="#">Use Cases</a></li>
                  <li><a href="#">Transparency</a></li>
                  <li><a href="#">Integration</a></li>
                </ul>
              </div>
              <div className="widget azzle_recent_posts_Widget">
                <h3 className="wp-block-heading">Recent Posts:</h3>
                <Link className="post-item" href="/blog/sghs-regulatory-compliance-guide">
                  <div className="post-thumb">
                    <img src="/assets/images/blog/blog1.png" alt="" />
                  </div>
                  <div className="post-text">
                    <div className="post-date">
                      January 15, 2025
                    </div>
                    <p>Understanding sGHS Regulatory Compliance with Bank of Ghana</p>
                  </div>
                </Link>

                <Link className="post-item" href="/blog/sghs-smart-contract-architecture">
                  <div className="post-thumb">
                    <img src="/assets/images/blog/blog2.png" alt="" />
                  </div>
                  <div className="post-text">
                    <div className="post-date">
                      January 12, 2025
                    </div>
                    <p>sGHS Smart Contract Architecture & Security Measures</p>
                  </div>
                </Link>

                <Link className="post-item" href="/blog/sghs-reserve-management-model">
                  <div className="post-thumb">
                    <img src="/assets/images/blog/blog3.png" alt="" />
                  </div>
                  <div className="post-text">
                    <div className="post-date">
                      January 10, 2025
                    </div>
                    <p>How sGHS Reserve Management Ensures 1:1 Backing</p>
                  </div>
                </Link>
              </div>
              <div className="widget">
                <h3 className="wp-block-heading">Tags:</h3>
                <div className="wp-block-tag-cloud">
                  <a href="#">sGHS</a>
                  <a href="#">Stablecoin</a>
                  <a href="#">Ghana Cedi</a>
                  <a href="#">Digital Currency</a>
                  <a href="#">Blockchain</a>
                  <a href="#">Regulatory</a>
                  <a href="#">Bank of Ghana</a>
                  <a href="#">Compliance</a>
                </div>
              </div>
              <div className="widget">
                <h3 className="wp-block-heading">Subscribe</h3>
                <p>Subscribe to sGHS updates and get the latest news about Ghana's digital currency</p>
                <form action="#">
                  <div className="azzle-blog-subscriber">
                    <input type="email" placeholder="Enter your email address" />
                    <button id="azzle-blog-subscribe" type="button">Subscribe Now</button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
