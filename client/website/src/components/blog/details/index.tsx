import Wrapper from "@/layouts/Wrapper";
import BlogDetailisArea from "./BlogDetailisArea";
import HeaderOne from "@/layouts/headers/HeaderOne";
import FooterOne from "@/layouts/footers/FooterOne";

 

export default function BlogDetails() {
  return (
     <Wrapper>
      <HeaderOne />
      <div id="smooth-wrapper">
        <div id="smooth-content">
          {/* <Breacrumb title="Learn Details" page="Learn Details" /> */}
          <BlogDetailisArea />           
          <FooterOne />
        </div>
      </div>
    </Wrapper>
  )
}
