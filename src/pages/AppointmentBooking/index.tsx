import { Button, Card, Input, InputNumber, List, Modal, Popconfirm, Select, Space, Table, Tabs, Tag, message } from 'antd';
import { useEffect, useState } from 'react';

const { TabPane } = Tabs;
const STATUS = ['Chờ duyệt', 'Xác nhận', 'Hoàn thành', 'Hủy'] as const;
const DAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;

type Status = (typeof STATUS)[number];
type Employee = { id: number; name: string; maxPerDay: number; workDays: string[]; startTime: string; endTime: string };
type Service = { id: number; name: string; price: number; duration: number };
type Appointment = { id: number; customerName: string; phone: string; date: string; time: string; employeeId: number; serviceId: number; status: Status };
type Review = { id: number; appointmentId: number; employeeId: number; rating: number; comment: string; reply?: string };
type Data = { employees: Employee[]; services: Service[]; appointments: Appointment[]; reviews: Review[] };

const STORAGE_KEY = 'appointment_app_data_v1';
const empty: Data = { employees: [], services: [], appointments: [], reviews: [] };
const readStorage = (): Data => {
	if (typeof window === 'undefined') return empty;
	try {
		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (!raw) return empty;
		const parsed = JSON.parse(raw) as Partial<Data>;
		return {
			employees: Array.isArray(parsed.employees) ? parsed.employees : [],
			services: Array.isArray(parsed.services) ? parsed.services : [],
			appointments: Array.isArray(parsed.appointments) ? parsed.appointments : [],
			reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
		};
	} catch {
		message.warning('Không đọc được dữ liệu, tạo mới');
		return empty;
	}
};
const nextId = (items: { id: number }[]) => (items.length ? Math.max(...items.map((i) => i.id)) + 1 : 1);
const toWeekday = (date: string) => {
	const d = new Date(`${date}T00:00:00`);
	const day = d.getDay();
	return day === 0 ? 'CN' : `T${day + 1}`;
};

const AppointmentBooking = () => {
	const [data, setData] = useState<Data>(() => readStorage());
	const { employees, services, appointments, reviews } = data;
	const [employeeForm, setEmployeeForm] = useState({ name: '', maxPerDay: 5, workDays: ['T2', 'T3', 'T4', 'T5', 'T6'], startTime: '09:00', endTime: '17:00' });
	const [editingEmployeeId, setEditingEmployeeId] = useState<number | null>(null);
	const [serviceForm, setServiceForm] = useState({ name: '', price: 100000, duration: 30 });
	const [editingServiceId, setEditingServiceId] = useState<number | null>(null);
	const [appointmentForm, setAppointmentForm] = useState({ customerName: '', phone: '', date: new Date().toISOString().slice(0, 10), time: '09:00', employeeId: undefined as number | undefined, serviceId: undefined as number | undefined });
	const [reviewModalOpen, setReviewModalOpen] = useState(false);
	const [reviewForm, setReviewForm] = useState<{ appointmentId?: number; employeeId?: number; rating: number; comment: string }>({ rating: 5, comment: '' });

	useEffect(() => {
		if (typeof window === 'undefined') return;
		window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
	}, [data]);

	const update = <K extends keyof Data>(key: K, value: Data[K]) => setData((prev) => ({ ...prev, [key]: value }));
	const getService = (id: number) => services.find((s) => s.id === id);
	const getEmployee = (id: number) => employees.find((e) => e.id === id);
	const avgRating = (employeeId: number) => {
		const list = reviews.filter((r) => r.employeeId === employeeId);
		if (!list.length) return '-';
		const avg = list.reduce((sum, r) => sum + r.rating, 0) / list.length;
		return Math.round(avg * 10) / 10;
	};

	const saveEmployee = () => {
		const name = employeeForm.name.trim();
		if (!name) {
            message.warning('Nhập tên nhân viên');
            return;
        }
		if (!employeeForm.workDays.length) {
            message.warning('Chọn ngày làm việc');
            return;
        }
		if (editingEmployeeId) {
			update('employees', employees.map((e) => (e.id === editingEmployeeId ? { ...e, ...employeeForm, name } : e)));
			setEditingEmployeeId(null);
			message.success('Đã cập nhật nhân viên');
		} else {
			update('employees', [...employees, { id: nextId(employees), ...employeeForm, name }]);
			message.success('Đã thêm nhân viên');
		}
		setEmployeeForm({ name: '', maxPerDay: 5, workDays: ['T2', 'T3', 'T4', 'T5', 'T6'], startTime: '09:00', endTime: '17:00' });
	};

	const saveService = () => {
		const name = serviceForm.name.trim();
		if (!name) {
            message.warning('Nhập tên dịch vụ');
            return;
        }
		if (editingServiceId) {
			update('services', services.map((s) => (s.id === editingServiceId ? { ...s, ...serviceForm, name } : s)));
			setEditingServiceId(null);
			message.success('Đã cập nhật dịch vụ');
		} else {
			update('services', [...services, { id: nextId(services), ...serviceForm, name }]);
			message.success('Đã thêm dịch vụ');
		}
		setServiceForm({ name: '', price: 100000, duration: 30 });
	};

	const addAppointment = () => {
		const { customerName, phone, date, time, employeeId, serviceId } = appointmentForm;
		if (!customerName.trim() || !phone.trim() || !employeeId || !serviceId) {
            message.warning('Nhập đủ thông tin lịch hẹn');
            return;
        }
		const emp = getEmployee(employeeId);
		if (!emp) {
            message.error('Không tìm thấy nhân viên');
            return;
        }
		const weekday = toWeekday(date);
		if (!emp.workDays.includes(weekday)) {
            message.warning('Nhân viên không làm ngày này');
            return;
        }
		if (time < emp.startTime || time > emp.endTime) {
            message.warning('Giờ đặt ngoài giờ làm');
            return;
        }
		const sameDay = appointments.filter((a) => a.employeeId === employeeId && a.date === date && a.status !== 'Hủy');
		if (sameDay.length >= emp.maxPerDay) {
            message.warning('Nhân viên đã đủ lịch trong ngày');
            return;
        }
		const conflict = appointments.some((a) => a.employeeId === employeeId && a.date === date && a.time === time && a.status !== 'Hủy');
		if (conflict) {
            message.warning('Trùng lịch đã có');
            return;
        }
		update('appointments', [{ id: nextId(appointments), customerName, phone, date, time, employeeId, serviceId, status: 'Chờ duyệt' }, ...appointments]);
		message.success('Đã tạo lịch hẹn');
		setAppointmentForm({ ...appointmentForm, customerName: '', phone: '' });
	};

	const openReview = (appt: Appointment) => {
		setReviewForm({ appointmentId: appt.id, employeeId: appt.employeeId, rating: 5, comment: '' });
		setReviewModalOpen(true);
	};
	const saveReview = () => {
		if (!reviewForm.appointmentId || !reviewForm.employeeId) return;
		if (!reviewForm.comment.trim()) {
            message.warning('Nhập nhận xét');
            return;
        }
		update('reviews', [{ id: nextId(reviews), appointmentId: reviewForm.appointmentId, employeeId: reviewForm.employeeId, rating: reviewForm.rating, comment: reviewForm.comment }, ...reviews]);
		setReviewModalOpen(false);
	};

	const countByDay: Record<string, number> = {};
	const countByMonth: Record<string, number> = {};
	const revenueByService: Record<number, number> = {};
	const revenueByEmployee: Record<number, number> = {};
	appointments.forEach((a) => {
		countByDay[a.date] = (countByDay[a.date] || 0) + 1;
		const month = a.date.slice(0, 7);
		countByMonth[month] = (countByMonth[month] || 0) + 1;
		if (a.status === 'Hoàn thành') {
			const price = getService(a.serviceId)?.price || 0;
			revenueByService[a.serviceId] = (revenueByService[a.serviceId] || 0) + price;
			revenueByEmployee[a.employeeId] = (revenueByEmployee[a.employeeId] || 0) + price;
		}
	});

	return (
		<Card>
			<Tabs defaultActiveKey="employees">
				<TabPane tab="Nhân viên" key="employees">
					<Space direction="vertical" style={{ width: '100%' }}>
						<Space wrap>
							<Input placeholder="Tên nhân viên" value={employeeForm.name} onChange={(e) => setEmployeeForm({ ...employeeForm, name: e.target.value })} />
							<InputNumber min={1} value={employeeForm.maxPerDay} onChange={(v) => setEmployeeForm({ ...employeeForm, maxPerDay: Number(v) || 1 })} />
							<Select mode="multiple" value={employeeForm.workDays} onChange={(v) => setEmployeeForm({ ...employeeForm, workDays: v })} options={DAYS.map((d) => ({ value: d, label: d }))} style={{ minWidth: 200 }} />
							<Input placeholder="Giờ bắt đầu" value={employeeForm.startTime} onChange={(e) => setEmployeeForm({ ...employeeForm, startTime: e.target.value })} />
							<Input placeholder="Giờ kết thúc" value={employeeForm.endTime} onChange={(e) => setEmployeeForm({ ...employeeForm, endTime: e.target.value })} />
							<Button type="primary" onClick={saveEmployee}>{editingEmployeeId ? 'Cập nhật' : 'Thêm'}</Button>
						</Space>
						<Table rowKey="id" dataSource={employees} pagination={false} columns={[
							{ title: 'Tên', dataIndex: 'name' },
							{ title: 'Tối đa/ngày', dataIndex: 'maxPerDay', width: 110 },
							{ title: 'Ngày làm', render: (_, r) => r.workDays.join(', ') },
							{ title: 'Giờ', render: (_, r) => `${r.startTime} - ${r.endTime}` },
							{ title: 'Đánh giá TB', render: (_, r) => avgRating(r.id) },
							{ title: 'Thao tác', render: (_, r) => (
								<Space>
									<a onClick={() => { setEmployeeForm(r); setEditingEmployeeId(r.id); }}>Sửa</a>
									<Popconfirm title="Xóa nhân viên?" onConfirm={() => update('employees', employees.filter((e) => e.id !== r.id))}><a>Xóa</a></Popconfirm>
								</Space>
							) },
						]} />
					</Space>
				</TabPane>

				<TabPane tab="Dịch vụ" key="services">
					<Space direction="vertical" style={{ width: '100%' }}>
						<Space wrap>
							<Input placeholder="Tên dịch vụ" value={serviceForm.name} onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })} />
							<InputNumber min={0} value={serviceForm.price} onChange={(v) => setServiceForm({ ...serviceForm, price: Number(v) || 0 })} />
							<InputNumber min={1} value={serviceForm.duration} onChange={(v) => setServiceForm({ ...serviceForm, duration: Number(v) || 1 })} />
							<Button type="primary" onClick={saveService}>{editingServiceId ? 'Cập nhật' : 'Thêm'}</Button>
						</Space>
						<Table rowKey="id" dataSource={services} pagination={false} columns={[
							{ title: 'Tên', dataIndex: 'name' },
							{ title: 'Giá', dataIndex: 'price', width: 120 },
							{ title: 'Thời gian', dataIndex: 'duration', width: 110 },
							{ title: 'Thao tác', render: (_, r) => (
								<Space>
									<a onClick={() => { setServiceForm(r); setEditingServiceId(r.id); }}>Sửa</a>
									<Popconfirm title="Xóa dịch vụ?" onConfirm={() => update('services', services.filter((s) => s.id !== r.id))}><a>Xóa</a></Popconfirm>
								</Space>
							) },
						]} />
					</Space>
				</TabPane>

				<TabPane tab="Lịch hẹn" key="appointments">
					<Space direction="vertical" style={{ width: '100%' }}>
						<Space wrap>
							<Input placeholder="Tên khách" value={appointmentForm.customerName} onChange={(e) => setAppointmentForm({ ...appointmentForm, customerName: e.target.value })} />
							<Input placeholder="SĐT" value={appointmentForm.phone} onChange={(e) => setAppointmentForm({ ...appointmentForm, phone: e.target.value })} />
							<Input type="date" value={appointmentForm.date} onChange={(e) => setAppointmentForm({ ...appointmentForm, date: e.target.value })} />
							<Input type="time" value={appointmentForm.time} onChange={(e) => setAppointmentForm({ ...appointmentForm, time: e.target.value })} />
							<Select placeholder="Nhân viên" value={appointmentForm.employeeId} onChange={(v) => setAppointmentForm({ ...appointmentForm, employeeId: v })} style={{ width: 170 }} options={employees.map((e) => ({ value: e.id, label: e.name }))} />
							<Select placeholder="Dịch vụ" value={appointmentForm.serviceId} onChange={(v) => setAppointmentForm({ ...appointmentForm, serviceId: v })} style={{ width: 170 }} options={services.map((s) => ({ value: s.id, label: s.name }))} />
							<Button type="primary" onClick={addAppointment}>Đặt lịch</Button>
						</Space>

						<Table rowKey="id" dataSource={appointments} columns={[
							{ title: 'Khách', dataIndex: 'customerName' },
							{ title: 'SĐT', dataIndex: 'phone', width: 110 },
							{ title: 'Dịch vụ', render: (_, r) => getService(r.serviceId)?.name || '--' },
							{ title: 'Nhân viên', render: (_, r) => getEmployee(r.employeeId)?.name || '--' },
							{ title: 'Ngày', dataIndex: 'date', width: 110 },
							{ title: 'Giờ', dataIndex: 'time', width: 80 },
							{ title: 'Trạng thái', render: (_, r) => (
								<Select value={r.status} onChange={(v) => update('appointments', appointments.map((a) => (a.id === r.id ? { ...a, status: v } : a)))} style={{ width: 130 }} options={STATUS.map((s) => ({ value: s, label: s }))} />
							) },
							{ title: 'Thao tác', render: (_, r) => (
								<Popconfirm title="Xóa lịch hẹn?" onConfirm={() => update('appointments', appointments.filter((a) => a.id !== r.id))}><a>Xóa</a></Popconfirm>
							) },
						]} />
					</Space>
				</TabPane>

				<TabPane tab="Đánh giá" key="reviews">
					<Space direction="vertical" style={{ width: '100%' }}>
						<List bordered dataSource={appointments.filter((a) => a.status === 'Hoàn thành')} renderItem={(a) => {
							const done = reviews.find((r) => r.appointmentId === a.id);
							return (
								<List.Item actions={[done ? <Tag color="green">Đã đánh giá</Tag> : <a onClick={() => openReview(a)}>Đánh giá</a>]}>
									{a.customerName} - {getService(a.serviceId)?.name || '--'} - {getEmployee(a.employeeId)?.name || '--'}
								</List.Item>
							);
						}} />
						<Table rowKey="id" dataSource={reviews} pagination={false} columns={[
							{ title: 'Nhân viên', render: (_, r) => getEmployee(r.employeeId)?.name || '--' },
							{ title: 'Sao', dataIndex: 'rating', width: 70 },
							{ title: 'Nhận xét', dataIndex: 'comment' },
							{ title: 'Phản hồi', render: (_, r) => (
								<Input placeholder="Phản hồi" value={r.reply} onChange={(e) => update('reviews', reviews.map((x) => (x.id === r.id ? { ...x, reply: e.target.value } : x)))} />
							) },
						]} />
					</Space>
				</TabPane>

				<TabPane tab="Thống kê" key="stats">
					<Space direction="vertical" style={{ width: '100%' }}>
						<Card size="small" title="Số lịch hẹn theo ngày">
							{Object.keys(countByDay).length ? <List dataSource={Object.entries(countByDay)} renderItem={([k, v]) => <List.Item>{k}: {v}</List.Item>} /> : <div>Chưa có dữ liệu</div>}
						</Card>
						<Card size="small" title="Số lịch hẹn theo tháng">
							{Object.keys(countByMonth).length ? <List dataSource={Object.entries(countByMonth)} renderItem={([k, v]) => <List.Item>{k}: {v}</List.Item>} /> : <div>Chưa có dữ liệu</div>}
						</Card>
						<Card size="small" title="Doanh thu theo dịch vụ">
							{Object.keys(revenueByService).length ? <List dataSource={Object.entries(revenueByService)} renderItem={([k, v]) => <List.Item>{getService(Number(k))?.name || '--'}: {v.toLocaleString()}</List.Item>} /> : <div>Chưa có dữ liệu</div>}
						</Card>
						<Card size="small" title="Doanh thu theo nhân viên">
							{Object.keys(revenueByEmployee).length ? <List dataSource={Object.entries(revenueByEmployee)} renderItem={([k, v]) => <List.Item>{getEmployee(Number(k))?.name || '--'}: {v.toLocaleString()}</List.Item>} /> : <div>Chưa có dữ liệu</div>}
						</Card>
					</Space>
				</TabPane>
			</Tabs>

			<Modal visible={reviewModalOpen} title="Đánh giá" onCancel={() => setReviewModalOpen(false)} onOk={saveReview}>
				<Space direction="vertical" style={{ width: '100%' }}>
					<Select value={reviewForm.rating} onChange={(v) => setReviewForm({ ...reviewForm, rating: v })} options={[1, 2, 3, 4, 5].map((v) => ({ value: v, label: `${v} sao` }))} style={{ width: 120 }} />
					<Input.TextArea rows={3} placeholder="Nhận xét" value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} />
				</Space>
			</Modal>
		</Card>
	);
};

export default AppointmentBooking;


