

export default function AboutHomeOne() {
  return (
    <>
      <div className="azzle-section-padding pt-0 overflow-hidden">
        <div className="container">
          <div className="row">
            <div className="col-lg-5">
              <div className="azzle-content-thumb" data-aos="fade-right" data-aos-delay="500">
                <img src="/assets/images/home1/thumb2.png" alt="Thumb" />
              </div>
            </div>
            <div className="col-lg-7 d-flex align-items-center">
              <div className="azzle-default-content pl-110" data-aos="fade-left" data-aos-delay="700">
                <h2>Empowering Ghana's Digital Economy</h2>
                <p>sGHS bridges Ghana's financial system with the global digital asset economy, ensuring that innovation, liquidity, and opportunity flow through the cedi rather than around it.</p>
                <p>By providing a programmable, interoperable cedi that flows seamlessly into mobile wallets, bank platforms, and fintech applications, sGHS unlocks new opportunities for growth while safeguarding Ghana's monetary sovereignty.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="azzle-section-padding pt-0 overflow-hidden">
        <div className="container">
          <div className="row">
            <div className="col-lg-5 order-lg-2">
              <div className="azzle-content-thumb" data-aos="zoom-in" data-aos-delay="500">
                <img src="/assets/images/home1/thumb1.png" alt="Thumb" />
              </div>
            </div>
            <div className="col-lg-7 d-flex align-items-center">
              <div className="azzle-default-content pr-110" data-aos="fade-up" data-aos-delay="700">
                <h2>Safe, Transparent & Regulator-Aligned</h2>
                <p className="mb-0">sGHS operates under strict regulatory compliance with the Bank of Ghana (BoG) and international AML/CTF standards, providing a credible, sovereign alternative to foreign-denominated stablecoins.</p>
                <div className="azzle-listicon-wrap mt-50">
                  <ul>
                    <li>
                      <img src="/assets/images/home1/arrow.svg" alt="Icon" />
                      <h3>100% backed by Ghana cedi reserves</h3>
                    </li>
                    <li>
                      <img src="/assets/images/home1/arrow.svg" alt="Icon" />
                      <h3>Independent audits and transparent reporting</h3>
                    </li>
                    <li>
                      <img src="/assets/images/home1/arrow.svg" alt="Icon" />
                      <h3>Multisignature governance prevents unilateral control</h3>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
