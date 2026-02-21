import Breacrumb from "@/common/Breacrumb";
import FooterOne from "@/layouts/footers/FooterOne";
import HeaderOne from "@/layouts/headers/HeaderOne";
import Wrapper from "@/layouts/Wrapper";
import FeesArea from "./FeesArea";

export default function Fees() {
  return (
     <Wrapper>
      <HeaderOne />
      <div id="smooth-wrapper">
        <div id="smooth-content">
          <Breacrumb title="sGHS Fees" page="sGHS Fees" />    
          <FeesArea />
          <FooterOne />         
        </div>
      </div>
    </Wrapper>
  )
}
