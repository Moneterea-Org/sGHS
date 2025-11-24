import HeaderOne from "@/layouts/headers/HeaderOne";
import Wrapper from "@/layouts/Wrapper";
import HeroHomeOne from "./HeroHome";
import FeaturesHomeOne from "./FeaturesHome";
import AboutHomeOne from "./AboutHome";
import VideoHomeOne from "./VideoHome";
import PricingHomeOne from "./PricingHome";
import FaqHomeOne from "./FaqHome";
import TestimonialHomeOne from "./TestimonialHome";
import FooterOne from "@/layouts/footers/FooterOne";

export default function Home() {
	return (
		<Wrapper>
			<HeaderOne />
			<div id="smooth-wrapper">
				<div id="smooth-content">
          <HeroHomeOne />
          <FeaturesHomeOne />
          <AboutHomeOne />
          <VideoHomeOne />
          <PricingHomeOne />
          <FaqHomeOne />
          {/* <TestimonialHomeOne /> */}
          <FooterOne />
        </div>
			</div>
		</Wrapper>
	);
}
