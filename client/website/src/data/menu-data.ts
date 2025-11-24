
interface MenuItem {
  title: string;
  path: string;
  has_submenu?: boolean;
  sub_menus?: {
    title: string;
    path: string;
    has_inner_submenu?: boolean;
    noBorder?: boolean;
    sub_menus?: { title: string; path: string; }[];
  }[];
  noBorder?: boolean;
}[];

const menu_data: MenuItem[] = [
  {
    title: "Home",
    has_submenu: false,
    path: "/",
  },
  {
    title: "Blog",
    has_submenu: false,
    path: "/blog",
  },
  {
    title: "Transparency",
    has_submenu: false,
    path: "/transparency",
  },
];


export default menu_data;