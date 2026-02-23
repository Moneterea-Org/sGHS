"use client";
import Link from "next/link";
import Slider from "react-slick";

const settings = {
  slidesToShow: 4,
  slidesToScroll: 1,
  autoplay: true,
  autoplaySpeed: 0,
  speed: 5000,
  arrows: false,
  pauseOnHover: false,
  cssEase: "linear",
  responsive: [{
    breakpoint: 1199,
    settings: {
      slidesToShow: 3
    }
  }, {
    breakpoint: 767,
    settings: {
      slidesToShow: 1
    }
  }]
}


export default function HeroHomeOne() {
  return (
    <div className="azzle-hero-section">
      <div className="azzle-hero-shape">
        <img src="/assets/images/home1/hero-bg.png" alt="bg" />
      </div>
      <div className="container">
        <div className="azzle-hero-content1">
          <h1 data-aos="fade-left" data-aos-delay="500">The Stable Ghana Cedis (sGHS)</h1>
          <p data-aos="zoom-in" data-aos-delay="700">A Ghana cedi-pegged, fiat-collateralized token designed to enable fast, low-cost, and programmable GHS-denominated payments for individuals and businesses across Ghana and the Ghanaian diaspora.</p>
          <div className="azzle-hero-button mt-50 d-flex gap-3 flex-wrap">
            <Link className="azzle-default-btn" data-aos="fade-up" data-aos-delay="900" href="/contact-us" data-text="Get Started">
              <span className="button-wraper">Get Started</span>
            </Link>
            <Link className="azzle-default-btn azzle-border-btn" data-aos="fade-up" data-aos-delay="900" href="https://app.sghs.so/auth/register" data-text="Create Account" target="_blank" rel="noopener noreferrer">
              <span className="button-wraper">Create Account</span>
            </Link>
          </div>
        </div>
        {/* <div className="azzle-hero-dashboard" data-aos="fade-up" data-aos-delay=".7s">
          <img src="/assets/images/home1/Dashboard.png" alt="Dashboard" />
        </div> */}
        {/* <div className="divider"></div> */}
        {/* <div className="azzle-brand-slider-wraper"> */}
          {/* <div className="azzle-brand-slider-title" data-aos="fade-up" data-aos-delay=".9s">
            <p>Trusted by financial institutions, businesses, and individuals across Ghana and the diaspora</p>
          </div> */}
          {/* <Slider {...settings} className="azzle-brand-slider"> */}
            {/* <div className="azzle-logo-icon-item">
              <img src="/assets/images/home1/icon1.svg" alt="Icon" />
            </div> */}
            {/* <div className="azzle-logo-icon-item">
              <img src="/assets/images/home1/icon2.svg" alt="Icon" />
            </div>
            <div className="azzle-logo-icon-item">
              <img src="/assets/images/home1/icon3.svg" alt="Icon" />
            </div> */}
            {/* <div className="azzle-logo-icon-item">
              <img src="/assets/images/home1/icon4.svg" alt="Icon" />
            </div>
            <div className="azzle-logo-icon-item">
              <img src="/assets/images/home1/icon5.svg" alt="Icon" />
            </div> */}
          {/* </Slider>
        </div> */}
      </div>
    </div>
  )
}
<div className="azzle-logo-icon-item">
<img src="/assets/images/home1/icon1.svg" alt="Icon" />
</div>
