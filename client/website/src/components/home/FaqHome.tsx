

"use client";
import { useState } from "react";
import Link from "next/link"; 
 

interface FaqItem {
  id: number;
  question: string;
  answer: string;
}

const faq_data: FaqItem[] = [
  {
    id: 1,
    question: "How is sGHS backed and secured?",
    answer:
      "Each sGHS token is backed 1:1 by Ghana cedi reserves held in segregated accounts at regulated financial institutions. Reserves consist solely of cash and short-term Government of Ghana securities, ensuring high liquidity and zero exposure to speculative assets.",
  },
  {
    id: 2,
    question: "Is sGHS regulated and compliant?",
    answer:
      "Yes, sGHS operates under strict regulatory compliance with the Bank of Ghana (BoG), Securities and Exchange Commission (SEC), and international AML/CTF standards. We implement robust KYC/AML controls, transaction monitoring, and adhere to FATF standards.",
  },
  {
    id: 3,
    question: "How does sGHS differ from other stablecoins?",
    answer:
      "sGHS is specifically designed for Ghana's digital economy, backed by Ghana cedis rather than foreign currencies. It complements existing mobile money and banking systems while providing programmable currency capabilities that connect Ghana to the global digital asset economy.",
  },
];


interface StyleProps {
  style_2?: boolean;
}

export default function FaqHomeOne({ style_2 = false }: StyleProps) {
  const [activeId, setActiveId] = useState<number>(1); 

  const toggleFaq = (index: number) => {
      if (activeId === index) {
      setActiveId(-1);
    } else {
      setActiveId(index);
    }
  };

 



  return (
    <section className={`${style_2 ? 'azzle-section-padding6' : 'azzle-section-padding pt-0'}`}>
      <div className="container">
        <div className="row"> 
          <div className="col-lg-6">
            <div
              className="azzle-default-content"
              data-aos="fade-up"
              data-aos-delay="500"
            >
              <h2>Frequently Asked Questions about sGHS</h2>
              <p>
                Get answers to common questions about the Stable Ghana Cedis (sGHS) 
                project, its regulatory compliance, technical architecture, and how it 
                benefits Ghana's digital economy.
              </p>
              <div className="mt-50">
                <Link
                  className="azzle-default-btn"
                  data-aos="fade-up"
                  data-aos-delay="700"
                  href="/faq"
                  data-text="View All FAQs"
                >
                  <span className="button-wraper">View All FAQs</span>
                </Link>
              </div>
            </div>
          </div>

          {/* FAQ items */}
          <div className="col-lg-5 offset-lg-1">
            <div
              className="azzle-faq-wrap1"
              data-aos="fade-up"
              data-aos-delay="700"
            >
              {faq_data.map((faq) => (
                <div
                  key={faq.id}
                  className={`azzle-faq-item ${
                    activeId === faq.id ? "open" : ""
                  }`}
                >
                  <div
                    className="azzle-faq-header"
                    onClick={() => toggleFaq(faq.id)}
                    style={{ cursor: "pointer" }}
                  >
                    <h3>{faq.question}</h3>
                    <div className="azzle-active-icon">
                      <img
                        src="/assets/images/home1/+.svg"
                        alt="toggle"
                        style={{
                          transform:
                            activeId === faq.id ? "rotate(45deg)" : "rotate(0)",
                          transition: "transform 0.3s ease",
                        }}
                      />
                    </div>
                  </div>
                  {activeId === faq.id && (
                    <div className="azzle-faq-body">
                      <p>{faq.answer}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
