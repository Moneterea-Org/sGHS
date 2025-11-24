import Link from "next/link";



export default function BlogDetailisArea() {
  return (
    <div className="section azzle-section-padding6">
      <div className="container">
        <div className="row">
          <div className="col-lg-8" data-aos="fade-up" data-aos-delay="900">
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

                <div className="post-tag-wrap">
                  <div className="post-tag">
                    <h3>Tags:</h3>
                    <div className="wp-block-tag-cloud">
                      <a href="#">sGHS</a>
                      <a href="#">Regulatory</a>
                      <a href="#">Bank of Ghana</a>
                      <a href="#">Compliance</a>
                    </div>
                  </div>
                  <div className="post-like-comment">
                    <ul>
                      <li><a href="#"><img src="/assets/images/blog/like.png" alt="" />175</a></li>
                      <li><a href="#"><img src="/assets/images/blog/comment.png" alt="" />23</a></li>
                    </ul>
                  </div>
                </div>
                <div className="post-comment">
                  <h3>Comments:</h3>
                  <ul>
                    <li>
                      <div className="post-comment-wrap">
                        <div className="post-comment-thumb">
                          <img src="/assets/images/team/team5.png" alt="" />
                        </div>
                        <div className="post-comment-data">
                          <a className="comment-reply" href="#">Reply</a>
                          <strong>Kwame Asante</strong>
                          <span>January 16, 2025</span>
                          <p>Excellent explanation of sGHS regulatory compliance! This gives me confidence in the project's commitment to operating within Ghana's financial regulations.</p>
                        </div>
                      </div>
                    </li>
                    <li className="children">
                      <div className="post-comment-wrap">
                        <div className="post-comment-thumb">
                          <img src="/assets/images/team/team6.png" alt="" />
                        </div>
                        <div className="post-comment-data">
                          <a className="comment-reply" href="#">Reply</a>
                          <strong>Ama Serwaa</strong>
                          <span>January 17, 2025</span>
                          <p>Great to see how sGHS integrates with existing mobile money systems. This will make adoption much easier for everyday Ghanaians.</p>
                        </div>
                      </div>
                    </li>
                    <li>
                      <div className="post-comment-wrap">
                        <div className="post-comment-thumb">
                          <img src="/assets/images/team/team7.png" alt="" />
                        </div>
                        <div className="post-comment-data">
                          <a className="comment-reply" href="#">Reply</a>
                          <strong>Kofi Mensah</strong>
                          <span>January 18, 2025</span>
                          <p>The transparency features and monthly audits are impressive. This level of accountability will help build trust in digital currencies in Ghana.</p>
                        </div>
                      </div>
                    </li>
                  </ul>
                </div>
                <div className="comment-box">
                  <h3>Leave a comments:</h3>
                  <div className="azzle-contact-box">
                    <form action="#">
                      <div className="azzle-contact-column">
                        <div className="azzle-contact-field">
                          <label htmlFor="comment-name">Enter your name</label>
                          <input id="comment-name" type="text" placeholder="Ebenezer Nana Ofosu" required />
                        </div>
                        <div className="azzle-contact-field">
                          <label htmlFor="comment-email">Email address</label>
                          <input id="comment-email" type="email" placeholder="ebenezer@sghs.gh" required />
                        </div>
                      </div>
                      <div className="azzle-contact-field">
                        <label htmlFor="comment-message">Message</label>
                        <textarea id="comment-message" name="message" placeholder="Write your message here..." required></textarea>
                      </div>
                      <button id="azzle-main-submit-btn" type="submit">Send your message</button>
                    </form>
                  </div>
                </div>
              </div>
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
                <Link className="post-item" href="/learn/sghs-smart-contract-architecture">
                  <div className="post-thumb">
                    <img src="/assets/images/blog/blog1.png" alt="" />
                  </div>
                  <div className="post-text">
                    <div className="post-date">
                      January 12, 2025
                    </div>
                    <p>sGHS Smart Contract Architecture & Security Measures</p>
                  </div>
                </Link>

                <Link className="post-item" href="/learn/sghs-reserve-management-model">
                  <div className="post-thumb">
                    <img src="/assets/images/blog/blog2.png" alt="" />
                  </div>
                  <div className="post-text">
                    <div className="post-date">
                      January 10, 2025
                    </div>
                    <p>How sGHS Reserve Management Ensures 1:1 Backing</p>
                  </div>
                </Link>

                <Link className="post-item" href="/learn/sghs-use-cases-ghana-economy">
                  <div className="post-thumb">
                    <img src="/assets/images/blog/blog3.png" alt="" />
                  </div>
                  <div className="post-text">
                    <div className="post-date">
                      January 8, 2025
                    </div>
                    <p>sGHS Use Cases: Empowering Ghana's Digital Economy</p>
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
