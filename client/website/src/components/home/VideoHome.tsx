import ModalVideo from "@/modal/modalVideo";


export default function VideoHomeOne() {
  return (
    <section className="azzle-video-section">
      <div className="row">
        <div className="col-xl-6">
          <div className="azzle-video-thumb">
            <img src="/assets/images/home1/thumb3.png" alt="Thumb" />
            {/* <ModalVideo>
              <a className="azzle-popup-video video-init" href="https://www.youtube.com/watch?v=zE_WFiHnSlY">
                <img src="/assets/images/home1/play-btn.png" alt="" />
                <div className="waves wave-1"></div>
                <div className="waves wave-2"></div>
                <div className="waves wave-3"></div>
              </a>

            </ModalVideo> */}
          </div>
        </div>
        <div className="col-xl-6 d-flex align-items-center">
          <div className="azzle-video-wrap" data-aos="fade-up" data-aos-delay="500">
            <div className="azzle-video-content">
              <h2>Programmable Ghana Cedi for Digital Innovation</h2>
              <p>sGHS extends the cedi into new domains: global remittances, cross-border trade settlement, decentralized finance, and digital commerce. It's not a replacement for existing banks or mobile money systems, but a complementary layer that gives them new capabilities.</p>
              <div className="divider2"></div>
              <div className="azzle-counter-wrap">
                <div className="azzle-counter-item">
                  <h2 className="azzle-counter-data" aria-label="1:1">1:1</h2>
                  <p>Ghana cedi backing ratio</p>
                </div>
                <div className="azzle-counter-item">
                  <h2 className="azzle-counter-data" aria-label="100%">100%</h2>
                  <p>Regulatory compliance</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}
