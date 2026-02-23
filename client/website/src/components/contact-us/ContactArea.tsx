

export default function ContactArea() {
  return (
    <div className="azzle-section-padding">
      <div className="container">
        <div className="row">
          <div className="col-lg-6">
            <div className="azzle-default-content pr70" data-aos="fade-up" data-aos-delay="700">
              <h2>Connect with the sGHS Team</h2>
              <p className="mb-0">Have questions about sGHS, regulatory compliance, or integration opportunities? Our team is here to help you understand how the Stable Ghana Cedis can benefit your business or organization.</p>
              <div className="mt-50">
                <div className="azzle-contact-info-wrap">
                  <div className="azzle-contact-info-item">
                    <h5>General inquiries:</h5>
                    <a href="mailto:info@moneterea.com">info@moneterea.com</a>
                  </div>
                  <div className="azzle-contact-info-item">
                    <h5>Compliance questions:</h5>
                    <a href="mailto:compliance@moneterea.com">compliance@moneterea.com</a>
                  </div>
                  <div className="azzle-contact-info-item">
                    <h5>Technical support:</h5>
                    <a href="mailto:support@moneterea.com">support@moneterea.com</a>
                  </div>
                  <div className="azzle-contact-info-item">
                    <h5>Follow us:</h5>
                    <div className="azzle-social-wrap2 social-hover-orange">
                      <ul>
                        <li>
                          <a href="https://www.facebook.com">
                            <img src="/assets/images/home2/facebook.svg" alt="Icon" />
                          </a>
                        </li>
                        <li>
                          <a href="https://www.twitter.com">
                            <img src="/assets/images/home2/twitter.svg" alt="Icon" />
                          </a>
                        </li>
                        <li>
                          <a href="https://www.instagram.com">
                            <img src="/assets/images/home2/insta.svg" alt="Icon" />
                          </a>
                        </li>
                        <li>
                          <a href="https://www.linkedin.com">
                            <img src="/assets/images/home2/in.svg" alt="Icon" />
                          </a>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="col-lg-6">
            <div className="azzle-contact-box" data-aos="fade-up" data-aos-delay="900">
              <form action="#">
                <div className="azzle-contact-column">
                  <div className="azzle-contact-field">
                    <label>Full name</label>
                    <input type="text" placeholder=".ie Ebenezer Nana Ofosu" />
                  </div>
                  <div className="azzle-contact-field">
                    <label>Email address</label>
                    <input type="email" placeholder=".ie ebenezer@moneterea.com" />
                  </div>
                </div>
                {/* <div className="azzle-contact-column">
                  <div className="azzle-contact-field">
                    <label>Organization</label>
                    <input type="text" placeholder="Bank of Ghana" />
                  </div>
                  <div className="azzle-contact-field">
                    <label>Inquiry type</label>
                    <select>
                      <option value="">Select inquiry type</option>
                      <option value="general">General Information</option>
                      <option value="compliance">Compliance & Regulatory</option>
                      <option value="technical">Technical Integration</option>
                      <option value="partnership">Partnership Opportunities</option>
                      <option value="media">Media & Press</option>
                    </select>
                  </div>
                </div> */}
                <div className="azzle-contact-field">
                  <label>Message</label>
                  <textarea name="message" placeholder="Please describe your inquiry about sGHS, including any specific questions about compliance, integration, or partnership opportunities..."></textarea>
                </div>
                <button id="azzle-main-submit-btn" type="button">Send inquiry</button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
