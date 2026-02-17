"use client";
import Link from "next/link";

export default function PricingHomeOne() {

  return (
    <div className="azzle-section-padding2 position-r">
      <div className="azzle-pricing-shape">
        <img src="/assets/images/home1/pricing-shape.png" alt="bg" />
      </div>
      <div className="container">
        <div
          className="azzle-section-title center"
          data-aos="fade-up"
          data-aos-delay="500"
        >
          <h2>sGHS Use Cases & Benefits</h2>
          <p className="mt-20">Discover how sGHS empowers different sectors and user types across Ghana and the diaspora</p>
        </div>

        <div className="row">
          {/* Individuals */}
          <div className="col-xl-4 col-md-6">
            <div
              className="azzle-pricing-wrap"
              data-aos="fade-up"
              data-aos-delay="500"
            >
              <div className="azzle-pricing-header">
                <h3>Individuals</h3>
                <p>Personal & Family Use</p>
              </div>
              <div className="azzle-pricing-price">
                <h2>1:1</h2>
                <span>GHS Backing</span>
              </div>
              <div className="azzle-pricing-body">
                <p>
                  Fast, low-cost remittances, digital payments, and access to 
                  programmable finance while maintaining full Ghana cedi value.
                </p>
              </div>
              <div className="azzle-pricing-footer mt-50">
                <Link
                  className="azzle-default-btn d-block outline-btn"
                  href="/contact-us"
                >
                  Learn More
                </Link>
              </div>
            </div>
          </div>

          {/* Businesses */}
          <div className="col-xl-4 col-md-6">
            <div
              className="azzle-pricing-wrap active"
              data-aos="fade-up"
              data-aos-delay="700"
            >
              <div className="azzle-pricing-header">
                <h3>Businesses</h3>
                <p>SMEs & Enterprises</p>
              </div>
              <div className="azzle-pricing-price">
                <h2>100%</h2>
                <span>Compliant</span>
              </div>
              <div className="azzle-pricing-body">
                <p>
                  Cross-border trade settlement, programmable payments, and 
                  integration with existing banking and mobile money systems.
                </p>
              </div>
              <div className="azzle-pricing-footer mt-50">
                <Link
                  className="azzle-default-btn d-block outline-btn btn2"
                  href="/contact-us"
                >
                  Learn More
                </Link>
              </div>
            </div>
          </div>

          {/* Developers */}
          <div className="col-xl-4 col-md-6">
            <div
              className="azzle-pricing-wrap"
              data-aos="fade-up"
              data-aos-delay="900"
            >
              <div className="azzle-pricing-header">
                <h3>Developers</h3>
                <p>Fintech & Innovation</p>
              </div>
              <div className="azzle-pricing-price">
                <h2>24/7</h2>
                <span>Transparent</span>
              </div>
              <div className="azzle-pricing-body">
                <p>
                  Build applications, services, and markets anchored in the cedi 
                  with programmable currency capabilities and real-time transparency.
                </p>
              </div>
              <div className="azzle-pricing-footer mt-50">
                <Link
                  className="azzle-default-btn d-block outline-btn"
                  href="/contact-us"
                >
                  Learn More
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
