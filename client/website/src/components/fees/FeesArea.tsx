"use client";
import Link from "next/link";

export default function FeesArea() {
  return (
    <div className="azzle-section-padding">
      <div className="container">
        <div
          className="azzle-section-title center max-width-850 mb-5"
          data-aos="fade-up"
          data-aos-delay="500"
        >
          <h2>sGHS Fee Structure & Investment Model</h2>
          <p className="azzle-pricing-header mt-5">
            Transparent, competitive fees designed to support Ghana's digital economy while ensuring sustainable operations and regulatory compliance.
          </p>
        </div>

        {/* Operational Fees Section */}
        <div className="row mt-80">
          <div className="col-12">
            <div className="azzle-section-title center max-width-700" data-aos="fade-up" data-aos-delay="500">
              <h3>Operational Fees</h3>
              <p>Direct fee imposition on issuance and redemption to ensure sustainable operations</p>
            </div>
          </div>
        </div>

        <div className="row mt-50">
          {/* Issuance Fee */}
          <div className="col-xl-3 col-md-6">
            <div className="azzle-pricing-wrap" data-aos="fade-up" data-aos-delay="500">
              <div className="azzle-pricing-header">
                <h3>Issuance Fee</h3>
                <p>Direct sGHS purchases</p>
              </div>
              <div className="azzle-pricing-price">
                <h2>0.01%</h2>
              </div>
              <div className="azzle-pricing-body mb-2">
                <p>/ per transaction.</p>
              </div>
              
              <div className="azzle-pricing-body">
                <p>Low-cost fee for minting new sGHS tokens from Ghana cedi deposits, ensuring affordable access to digital currency.</p>
              </div>
              <div className="azzle-pricing-feature">
                <ul>
                  <li>
                    <img src="/assets/images/home1/check.png" alt="check" />
                    Transparent pricing
                  </li>
                  <li>
                    <img src="/assets/images/home1/check.png" alt="check" />
                    No hidden costs
                  </li>
                  <li>
                    <img src="/assets/images/home1/check.png" alt="check" />
                    Instant settlement
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Redemption Fee */}
          <div className="col-xl-3 col-md-6">
            <div className="azzle-pricing-wrap active" data-aos="fade-up" data-aos-delay="700">
              <div className="azzle-pricing-header">
                <h3>Redemption Fee</h3>
                <p>Minimum sGHS 100,000</p>
              </div>
              <div className="azzle-pricing-price">
                <h2>0.01%</h2>
              </div>
              <div className="azzle-pricing-body mb-2">
                <p>or sGHS 1,000</p>
              </div>
              <div className="azzle-pricing-body">
                <p>Greater of 0.01% or sGHS 1,000 for redemptions. Minimum redemption threshold ensures efficient processing.</p>
              </div>
              <div className="azzle-pricing-feature">
                <ul>
                  <li>
                    <img src="/assets/images/home1/check2.png" alt="check" />
                    Guaranteed liquidity
                  </li>
                  <li>
                    <img src="/assets/images/home1/check2.png" alt="check" />
                    Same-day processing
                  </li>
                  <li>
                    <img src="/assets/images/home1/check2.png" alt="check" />
                    Full reserve backing
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Account Verification */}
          <div className="col-xl-3 col-md-6">
            <div className="azzle-pricing-wrap" data-aos="fade-up" data-aos-delay="900">
              <div className="azzle-pricing-header">
                <h3>Verification</h3>
                <p>One-time fee</p>
              </div>
              <div className="azzle-pricing-price">
                <h2>1,000</h2>
              </div>
              <div className="azzle-pricing-body mb-2">
                <p>sGHS.</p>
              </div>
              <div className="azzle-pricing-body">
                <p>One-time account verification fee covering KYC/AML compliance, identity verification, and regulatory requirements.</p>
              </div>
              <div className="azzle-pricing-feature">
                <ul>
                  <li>
                    <img src="/assets/images/home1/check.png" alt="check" />
                    Full KYC compliance
                  </li>
                  <li>
                    <img src="/assets/images/home1/check.png" alt="check" />
                    AML screening
                  </li>
                  <li>
                    <img src="/assets/images/home1/check.png" alt="check" />
                    Secure verification
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Investment Yield */}
          <div className="col-xl-3 col-md-6">
            <div className="azzle-pricing-wrap" data-aos="fade-up" data-aos-delay="1100">
              <div className="azzle-pricing-header">
                <h3>Investment Yield</h3>
                <p>Reserve management</p>
              </div>
              <div className="azzle-pricing-price">
                <h2>Yield</h2>
              </div>
              <div className="azzle-pricing-body mb-2">
                <p>generating.</p>
              </div>
              <div className="azzle-pricing-body">
                <p>Investing in short-term treasury bills and other interest-bearing assets to generate sustainable returns on reserves.</p>
              </div>
              <div className="azzle-pricing-feature">
                <ul>
                  <li>
                    <img src="/assets/images/home1/check.png" alt="check" />
                    Gov. securities
                  </li>
                  <li>
                    <img src="/assets/images/home1/check.png" alt="check" />
                    Low-risk investments
                  </li>
                  <li>
                    <img src="/assets/images/home1/check.png" alt="check" />
                    Transparent reporting
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Fee Comparison Section */}
        <div className="row mt-100">
          <div className="col-12">
            <div className="azzle-section-title center max-width-700 mt-5" data-aos="fade-up" data-aos-delay="500">
              <h3>Why sGHS Fees Are Competitive</h3>
              <p>Our fee structure is designed to support Ghana's digital economy while maintaining regulatory compliance</p>
            </div>
          </div>
        </div>

        <div className="row mt-30">
          <div className="col-lg-4 col-md-6">
            <div className="azzle-iconbox-wrap" data-aos="fade-up" data-aos-delay="500">
              <div className="azzle-iconbox-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="70" height="70" viewBox="0 0 70 70" fill="none">
                  <path fillRule="evenodd" clipRule="evenodd" d="M35 8.70058L23.3333 0V23.3333H0L8.70058 35L1.01993e-06 46.6665H23.3333V23.3333H36.6665V0L35 8.70058ZM61.2994 35L70 23.3334H36.6665V46.6665H23.3333V70L35 61.2994L46.6665 70V46.6665H70L61.2994 35Z" fill="black" />
                </svg>
              </div>
              <div className="azzle-iconbox-content">
                <h3>Regulatory Compliance</h3>
                <p>Fees support Bank of Ghana compliance, AML/KYC infrastructure, and regulatory reporting requirements.</p>
              </div>
            </div>
          </div>

          <div className="col-lg-4 col-md-6">
            <div className="azzle-iconbox-wrap" data-aos="fade-up" data-aos-delay="700">
              <div className="azzle-iconbox-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="70" height="70" viewBox="0 0 70 70" fill="none">
                  <path fillRule="evenodd" clipRule="evenodd" d="M0 55.4417C16.155 50.3359 19.6652 53.8457 14.5591 70C23.9937 53.8457 46.0065 53.8457 55.441 70C50.3384 53.8457 53.8489 50.3359 70 55.4417C53.8489 46.0075 53.8489 23.9961 70 14.5621C53.8489 19.6641 50.3384 16.1541 55.441 0C46.0065 16.1541 23.9937 16.1541 14.5591 0C19.6652 16.1541 16.155 19.6641 0 14.5621C16.155 23.9961 16.155 46.0075 0 55.4417ZM35 47.95C42.1522 47.95 47.95 42.1522 47.95 35C47.95 27.8479 42.1522 22.05 35 22.05C27.8479 22.05 22.05 27.8479 22.05 35C22.05 42.1522 27.8479 47.95 35 47.95Z" fill="black" />
                </svg>
              </div>
              <div className="azzle-iconbox-content">
                <h3>Reserve Management</h3>
                <p>Fees fund segregated reserve accounts, independent audits, and transparent reporting infrastructure.</p>
              </div>
            </div>
          </div>

          <div className="col-lg-4 col-md-6">
            <div className="azzle-iconbox-wrap" data-aos="fade-up" data-aos-delay="900">
              <div className="azzle-iconbox-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="70" height="70" viewBox="0 0 70 70" fill="none">
                  <g clipPath="url(#clip0_1_4318)">
                    <path d="M54.6224 50.3776L39.2444 35L54.6224 19.6223L70 35L54.6224 50.3776ZM15.3777 50.3776L0 35L15.3777 19.6223L30.7555 35L15.3777 50.3776ZM35 70L19.6223 54.6224L35 39.2444L50.3776 54.6224L35 70ZM35 30.7555L19.6223 15.3777L35 0L50.3776 15.3777L35 30.7555Z" fill="black" />
                  </g>
                  <defs>
                    <clipPath id="clip0_1_4318">
                      <rect width="70" height="70" fill="white" />
                    </clipPath>
                  </defs>
                </svg>
              </div>
              <div className="azzle-iconbox-content">
                <h3>Technology Infrastructure</h3>
                <p>Fees support blockchain infrastructure, smart contract security, and scalable payment rails.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Call to Action */}
        <div className="row mb-100">
          <div className="col-12">
            <div className="azzle-section-title center max-width-700 mt-5" data-aos="fade-up" data-aos-delay="500">
              <h3>Ready to Get Started with sGHS?</h3>
              <p>Join Ghana's digital economy with transparent, competitive fees and full regulatory compliance</p>
            </div>
            <div className="azzle-hero-button mt-20 center" data-aos="fade-up" data-aos-delay="700">
              <Link className="azzle-default-btn" href="/contact-us" data-text="Contact Us">
                <span className="button-wraper">Contact Us</span>
              </Link>
              <Link className="azzle-default-btn outline-btn" href="/whitepaper" data-text="Read Whitepaper">
                <span className="button-wraper">Read Whitepaper</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
