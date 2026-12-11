import { useSelector } from "react-redux"
import { Navigate } from "react-router-dom"

const AdminProtected = ({ children, test }) => {
    const { user } = useSelector(state => state.auth)
    return user
        ? children
        : <Navigate to="/login" />
}

export default AdminProtected