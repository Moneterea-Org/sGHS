import Breacrumb from "@/common/Breacrumb";
import FooterOne from "@/layouts/footers/FooterOne";
import HeaderOne from "@/layouts/headers/HeaderOne";
import Wrapper from "@/layouts/Wrapper";
import TransparencyArea from "./TransparencyArea";

export default function Transparency() {
  return (
     <Wrapper>
      <HeaderOne />
      <div id="smooth-wrapper">
        <div id="smooth-content">
          {/* <Breacrumb title="Transparency" page="Transparency" />     */}
          <TransparencyArea />
          <FooterOne />         
        </div>
      </div>
    </Wrapper>
  )
}
