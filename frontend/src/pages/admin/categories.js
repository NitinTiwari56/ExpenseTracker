import AdminService from "../../services/adminService";
import Header from "../../components/utils/header";
import Loading from "../../components/utils/loading";
import useCategories from "../../hooks/useCategories";
import { useNavigate } from "react-router-dom";
import Info from "../../components/utils/Info";
import Container from "../../components/utils/Container";
import toast, { Toaster } from "react-hot-toast";

function AdminCategoriesManagement() {
    const [data, isFetching] = useCategories([]);

    const disableOrEnable = async (categoryId) => {
        await AdminService.disableOrEnableCategory(categoryId).then(
            (response) => {
                if (response.data.status === "SUCCESS") {
                    window.location.reload();
                }
            },
            () => {
                toast.error("Failed to update category: Try again later!");
            }
        );
    };

    return (
        <Container activeNavId={6}>
            <Header title="Categories" />
            <Toaster />
            {isFetching && <Loading />}
            {!isFetching && data.length === 0 && (
                <Info text="No categories found!" />
            )}
            {!isFetching && data.length !== 0 && (
                <table>
                    <thead>
                        <CategoriesTableHeader />
                    </thead>
                    <tbody>
                        <CategoriesTableBody
                            data={data}
                            disableOrEnable={disableOrEnable}
                        />
                    </tbody>
                </table>
            )}
        </Container>
    );
}

export default AdminCategoriesManagement;

function CategoriesTableHeader() {
    return (
        <tr>
            <th>Category Id</th>
            <th>Category Name</th>
            <th>Type</th>
            <th>Status</th>
            <th>Action</th>
        </tr>
    );
}

function CategoriesTableBody({ data, disableOrEnable }) {
    const navigate = useNavigate();

    const onEditClick = (category) => {
        localStorage.setItem("categoryToEdit", JSON.stringify(category));
        navigate(`/admin/editCategory/${category.categoryId}`);
    };

    return data.map((item) => {
        return (
            <tr key={item.categoryId}>
                <td>{"C" + String(item.categoryId).padStart(5, "0")}</td>
                <td>{item.categoryName}</td>
                <td>{item.transactionType.transactionTypeName}</td>
                <td>
                    {item.enabled ? (
                        <span className="cc-badge-status is-enabled">
                            Enabled
                        </span>
                    ) : (
                        <span className="cc-badge-status is-disabled">
                            Disabled
                        </span>
                    )}
                </td>
                <td style={{ display: "flex", gap: "8px" }}>
                    <button className="outline" onClick={() => onEditClick(item)}>
                        Edit
                    </button>
                    {item.enabled ? (
                        <button
                            onClick={() => disableOrEnable(item.categoryId)}
                            className="btn-terracotta"
                        >
                            Disable
                        </button>
                    ) : (
                        <button
                            onClick={() => disableOrEnable(item.categoryId)}
                            className="btn-sage"
                        >
                            Enable
                        </button>
                    )}
                </td>
            </tr>
        );
    });
}
