import { Avatar, Button, Input, Modal, Select, Space, Table, Tabs, message } from 'antd';
import { useState } from 'react';
import Chart from 'react-apexcharts';

const { TabPane } = Tabs;

type Status = 'Pending' | 'Approved' | 'Rejected';
type Club = { id: number; name: string; founded: string; desc: string; manager: string; active: boolean; avatar: string };
type App = { id: number; name: string; email: string; phone: string; gender: string; address: string; skill: string; clubId: number; reason: string; status: Status; note: string; history: string[] };

const clubsSeed: Club[] = [
	{ id: 1, name: 'CLB Tin học', founded: '2020-09-01', desc: '<b>Học tập</b> và chia sẻ', manager: 'Nguyễn Văn A', active: true, avatar: '' },
	{ id: 2, name: 'CLB Bóng đá', founded: '2019-03-15', desc: 'Luyện tập hằng tuần', manager: 'Trần Thị B', active: true, avatar: '' },
	{ id: 3, name: 'CLB Âm nhạc', founded: '2021-01-20', desc: 'Biểu diễn và giao lưu', manager: 'Lê Văn C', active: false, avatar: '' },
];
const appsSeed: App[] = [
	{ id: 1, name: 'Phạm Minh K', email: 'k@gmail.com', phone: '0912345678', gender: 'Nam', address: 'Hà Nội', skill: 'Design', clubId: 1, reason: 'Yêu thích CNTT', status: 'Pending', note: '', history: [] },
	{ id: 2, name: 'Ngô Thu H', email: 'h@gmail.com', phone: '0987654321', gender: 'Nữ', address: 'Đà Nẵng', skill: 'Bóng đá', clubId: 2, reason: 'Muốn rèn luyện', status: 'Approved', note: '', history: [] },
];

const nowText = () => { const d = new Date(); return `${d.toTimeString().slice(0, 5)} ${d.toLocaleDateString('vi-VN')}`; };
const newClub = (): Club => ({ id: 0, name: '', founded: '', desc: '', manager: '', active: true, avatar: '' });
const newApp = (clubId: number): App => ({ id: 0, name: '', email: '', phone: '', gender: 'Nam', address: '', skill: '', clubId, reason: '', status: 'Pending', note: '', history: [] });

const QuanLiCLB = () => {
	const [clubs, setClubs] = useState<Club[]>(clubsSeed);
	const [apps, setApps] = useState<App[]>(appsSeed);
	const [kw, setKw] = useState('');
	const [clubOpen, setClubOpen] = useState(false);
	const [clubForm, setClubForm] = useState<Club>(newClub());
	const [appOpen, setAppOpen] = useState(false);
	const [appForm, setAppForm] = useState<App>(newApp(clubsSeed[0]?.id || 0));
	const [selectedIds, setSelectedIds] = useState<number[]>([]);
	const [actionOpen, setActionOpen] = useState(false);
	const [actionType, setActionType] = useState<Status>('Approved');
	const [actionIds, setActionIds] = useState<number[]>([]);
	const [rejectReason, setRejectReason] = useState('');
	const [memberClubId, setMemberClubId] = useState<number | undefined>(undefined);
	const [memberSelected, setMemberSelected] = useState<number[]>([]);
	const [moveOpen, setMoveOpen] = useState(false);
	const [moveTarget, setMoveTarget] = useState<number | undefined>(undefined);

	const clubName = (id: number) => clubs.find((c) => c.id === id)?.name || '---';
	const filteredClubs = clubs.filter((c) => {
		const key = kw.toLowerCase();
		return !key || c.name.toLowerCase().includes(key) || c.manager.toLowerCase().includes(key);
	});

	const openClub = (c?: Club) => { setClubForm(c ? { ...c } : newClub()); setClubOpen(true); };
	const saveClub = () => {
		if (!clubForm.name.trim()) { message.warning('Nhập tên CLB'); return; }
		const id = clubForm.id || Date.now();
		setClubs(clubForm.id ? clubs.map((c) => (c.id === id ? { ...clubForm, id } : c)) : [...clubs, { ...clubForm, id }]);
		setClubOpen(false);
	};

	const openApp = (a?: App) => { const base = newApp(clubs[0]?.id || 0); setAppForm(a ? { ...a } : base); setAppOpen(true); };
	const saveApp = () => {
		if (!appForm.name.trim() || !appForm.email.trim()) { message.warning('Nhập đủ thông tin'); return; }
		const id = appForm.id || Date.now();
		setApps(appForm.id ? apps.map((a) => (a.id === id ? { ...appForm, id } : a)) : [{ ...appForm, id }, ...apps]);
		setAppOpen(false);
	};

	const changeStatus = (ids: number[], status: Status, reason = '') => {
		setApps(apps.map((a) => {
			if (!ids.includes(a.id)) return a;
			const history = [...a.history, `Admin đã ${status} vào lúc ${nowText()}${reason ? ` với lý do: ${reason}` : ''}`];
			return { ...a, status, note: status === 'Rejected' ? reason : '', history };
		}));
		setSelectedIds([]);
	};
	const openAction = (ids: number[], type: Status) => { setActionIds(ids); setActionType(type); setRejectReason(''); setActionOpen(true); };
	const handleActionOk = () => { if (actionType === 'Rejected' && !rejectReason.trim()) { message.warning('Nhập lý do từ chối'); return; } changeStatus(actionIds, actionType, rejectReason.trim()); setActionOpen(false); };

	const viewApp = (a: App) => Modal.info({
		title: 'Chi tiết đơn', width: 520,
		content: (
			<Space direction="vertical" style={{ width: '100%' }}>
				<div>Họ tên: {a.name}</div><div>Email: {a.email}</div><div>SĐT: {a.phone}</div><div>Giới tính: {a.gender}</div>
				<div>Địa chỉ: {a.address}</div><div>Sở trường: {a.skill}</div><div>CLB: {clubName(a.clubId)}</div>
				<div>Lý do: {a.reason}</div><div>Trạng thái: {a.status}</div><div>Ghi chú: {a.note || '-'}</div>
				<div>Lịch sử:</div>{a.history.length ? a.history.map((h, i) => <div key={i}>- {h}</div>) : <div>Chưa có</div>}
			</Space>
		),
	});

	const approvedMembers = apps.filter((a) => a.status === 'Approved');
	const memberRows = memberClubId ? approvedMembers.filter((a) => a.clubId === memberClubId) : approvedMembers;
	const moveMembers = () => { if (!moveTarget) { message.warning('Chọn CLB cần chuyển'); return; } setApps(apps.map((a) => (memberSelected.includes(a.id) ? { ...a, clubId: moveTarget, history: [...a.history, `Admin đổi CLB sang ${clubName(moveTarget)} lúc ${nowText()}`] } : a))); setMemberSelected([]); setMoveOpen(false); };
	const viewMembers = (club: Club) => Modal.info({
		title: `Thành viên ${club.name}`, width: 520,
		content: (
			<Table rowKey="id" dataSource={approvedMembers.filter((a) => a.clubId === club.id)} pagination={{ pageSize: 5 }} columns={[
				{ title: 'Họ tên', dataIndex: 'name' }, { title: 'Email', dataIndex: 'email' }, { title: 'SĐT', dataIndex: 'phone' },
			]} />
		),
	});

	const statuses: Status[] = ['Pending', 'Approved', 'Rejected'];
	const chartSeries = statuses.map((s) => ({ name: s, data: clubs.map((c) => apps.filter((a) => a.clubId === c.id && a.status === s).length) }));
	const chartOptions = { chart: { type: 'bar' }, plotOptions: { bar: { columnWidth: '55%' } }, xaxis: { categories: clubs.map((c) => c.name) } };

	return (
		<>
		<Tabs defaultActiveKey="clubs">
			<TabPane tab="Câu lạc bộ" key="clubs">
				<Space direction="vertical" style={{ width: '100%' }}>
					<Space><Input.Search placeholder="Tìm CLB" onChange={(e) => setKw(e.target.value)} allowClear /><Button type="primary" onClick={() => openClub()}>Thêm CLB</Button></Space>
					<Table rowKey="id" dataSource={filteredClubs} pagination={{ pageSize: 5 }} columns={[
						{ title: 'Ảnh', dataIndex: 'avatar', render: (v, r) => <Avatar src={v}>{r.name[0]}</Avatar> },
						{ title: 'Tên CLB', dataIndex: 'name', sorter: (a, b) => a.name.localeCompare(b.name) },
						{ title: 'Ngày TL', dataIndex: 'founded', sorter: (a, b) => a.founded.localeCompare(b.founded) },
						{ title: 'Mô tả', dataIndex: 'desc', render: (v) => <div dangerouslySetInnerHTML={{ __html: v }} /> },
						{ title: 'Chủ nhiệm', dataIndex: 'manager' },
						{ title: 'Hoạt động', dataIndex: 'active', render: (v) => (v ? 'Có' : 'Không') },
						{ title: 'Thao tác', render: (_, r) => (<Space><a onClick={() => openClub(r)}>Sửa</a><a onClick={() => setClubs(clubs.filter((c) => c.id !== r.id))}>Xóa</a><a onClick={() => viewMembers(r)}>Thành viên</a></Space>) },
					]} />
				</Space>
			</TabPane>

			<TabPane tab="Đơn đăng ký" key="apps">
				<Space direction="vertical" style={{ width: '100%' }}>
					<Space>
						<Button type="primary" onClick={() => openApp()}>Thêm đơn</Button>
						{selectedIds.length > 0 && (<><Button onClick={() => openAction(selectedIds, 'Approved')}>Duyệt {selectedIds.length}</Button><Button danger onClick={() => openAction(selectedIds, 'Rejected')}>Từ chối {selectedIds.length}</Button></>)}
					</Space>
					<Table rowKey="id" rowSelection={{ selectedRowKeys: selectedIds, onChange: (keys) => setSelectedIds(keys as number[]) }} dataSource={apps} pagination={{ pageSize: 5 }} columns={[
						{ title: 'Họ tên', dataIndex: 'name' }, { title: 'Email', dataIndex: 'email' }, { title: 'SĐT', dataIndex: 'phone' },
						{ title: 'Giới tính', dataIndex: 'gender' }, { title: 'Địa chỉ', dataIndex: 'address' }, { title: 'Sở trường', dataIndex: 'skill' },
						{ title: 'CLB', dataIndex: 'clubId', render: (v) => clubName(v) }, { title: 'Lý do', dataIndex: 'reason' },
						{ title: 'Trạng thái', dataIndex: 'status' }, { title: 'Ghi chú', dataIndex: 'note' },
						{ title: 'Thao tác', render: (_, r) => (<Space><a onClick={() => viewApp(r)}>Xem</a><a onClick={() => openApp(r)}>Sửa</a><a onClick={() => setApps(apps.filter((a) => a.id !== r.id))}>Xóa</a><a onClick={() => openAction([r.id], 'Approved')}>Duyệt</a><a onClick={() => openAction([r.id], 'Rejected')}>Từ chối</a></Space>) },
					]} />
				</Space>
			</TabPane>

			<TabPane tab="Thành viên" key="members">
				<Space direction="vertical" style={{ width: '100%' }}>
					<Space>
						<Select allowClear placeholder="Chọn CLB" style={{ width: 200 }} value={memberClubId} onChange={(v) => setMemberClubId(v)} options={clubs.map((c) => ({ value: c.id, label: c.name }))} />
						{memberSelected.length > 0 && <Button onClick={() => { setMoveOpen(true); setMoveTarget(undefined); }}>Đổi CLB ({memberSelected.length})</Button>}
					</Space>
					<Table rowKey="id" rowSelection={{ selectedRowKeys: memberSelected, onChange: (keys) => setMemberSelected(keys as number[]) }} dataSource={memberRows} pagination={{ pageSize: 5 }} columns={[
						{ title: 'Họ tên', dataIndex: 'name' }, { title: 'Email', dataIndex: 'email' }, { title: 'SĐT', dataIndex: 'phone' },
						{ title: 'CLB', dataIndex: 'clubId', render: (v) => clubName(v) },
						{ title: 'Thao tác', render: (_, r) => <a onClick={() => { setMemberSelected([r.id]); setMoveOpen(true); }}>Đổi CLB</a> },
					]} />
				</Space>
			</TabPane>

			<TabPane tab="Báo cáo" key="report">
				<Space style={{ width: '100%' }}>
					{['Số CLB', 'Pending', 'Approved', 'Rejected'].map((t, i) => (
						<div key={t} style={{ flex: 1, border: '1px solid #eee', padding: 12 }}>
							<div>{t}</div>
							<div style={{ fontSize: 20 }}>{[clubs.length, apps.filter((a) => a.status === 'Pending').length, apps.filter((a) => a.status === 'Approved').length, apps.filter((a) => a.status === 'Rejected').length][i]}</div>
						</div>
					))}
				</Space>
				<div style={{ marginTop: 16, border: '1px solid #eee', padding: 12 }}>
					<div style={{ marginBottom: 8, fontWeight: 500 }}>Đơn theo CLB</div>
					<Chart options={chartOptions as any} series={chartSeries as any} type="bar" height={320} />
				</div>
			</TabPane>
		</Tabs>

		<Modal visible={clubOpen} title={clubForm.id ? 'Sửa CLB' : 'Thêm CLB'} onOk={saveClub} onCancel={() => setClubOpen(false)}>
			<Space direction="vertical" style={{ width: '100%' }}>
				<Input placeholder="Tên CLB" value={clubForm.name} onChange={(e) => setClubForm({ ...clubForm, name: e.target.value })} />
				<Input type="date" value={clubForm.founded} onChange={(e) => setClubForm({ ...clubForm, founded: e.target.value })} />
				<Input placeholder="Chủ nhiệm" value={clubForm.manager} onChange={(e) => setClubForm({ ...clubForm, manager: e.target.value })} />
				<Select value={clubForm.active} onChange={(v) => setClubForm({ ...clubForm, active: v })} options={[{ value: true, label: 'Có hoạt động' }, { value: false, label: 'Không' }]} />
				<Input placeholder="Avatar URL" value={clubForm.avatar} onChange={(e) => setClubForm({ ...clubForm, avatar: e.target.value })} />
				<Input.TextArea rows={3} placeholder="Mô tả (HTML)" value={clubForm.desc} onChange={(e) => setClubForm({ ...clubForm, desc: e.target.value })} />
			</Space>
		</Modal>

		<Modal visible={appOpen} title={appForm.id ? 'Sửa đơn' : 'Thêm đơn'} onOk={saveApp} onCancel={() => setAppOpen(false)}>
			<Space direction="vertical" style={{ width: '100%' }}>
				<Input placeholder="Họ tên" value={appForm.name} onChange={(e) => setAppForm({ ...appForm, name: e.target.value })} />
				<Input placeholder="Email" value={appForm.email} onChange={(e) => setAppForm({ ...appForm, email: e.target.value })} />
				<Input placeholder="SĐT" value={appForm.phone} onChange={(e) => setAppForm({ ...appForm, phone: e.target.value })} />
				<Select value={appForm.gender} onChange={(v) => setAppForm({ ...appForm, gender: v })} options={['Nam', 'Nữ', 'Khác'].map((g) => ({ value: g, label: g }))} />
				<Input placeholder="Địa chỉ" value={appForm.address} onChange={(e) => setAppForm({ ...appForm, address: e.target.value })} />
				<Input placeholder="Sở trường" value={appForm.skill} onChange={(e) => setAppForm({ ...appForm, skill: e.target.value })} />
				<Select value={appForm.clubId} onChange={(v) => setAppForm({ ...appForm, clubId: v })} options={clubs.map((c) => ({ value: c.id, label: c.name }))} />
				<Input.TextArea rows={2} placeholder="Lý do đăng ký" value={appForm.reason} onChange={(e) => setAppForm({ ...appForm, reason: e.target.value })} />
				<Select value={appForm.status} onChange={(v) => setAppForm({ ...appForm, status: v })} options={statuses.map((s) => ({ value: s, label: s }))} />
				<Input.TextArea rows={2} placeholder="Ghi chú (nếu bị từ chối)" value={appForm.note} onChange={(e) => setAppForm({ ...appForm, note: e.target.value })} />
			</Space>
		</Modal>

		<Modal visible={actionOpen} title={actionType === 'Approved' ? 'Duyệt đơn' : 'Từ chối đơn'} onOk={handleActionOk} onCancel={() => setActionOpen(false)}>
			{actionType === 'Rejected' ? (
				<Input.TextArea rows={3} placeholder="Lý do từ chối" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
			) : (
				<div>Xác nhận duyệt {actionIds.length} đơn?</div>
			)}
		</Modal>

		<Modal visible={moveOpen} title={`Đổi CLB cho ${memberSelected.length} thành viên`} onOk={moveMembers} onCancel={() => setMoveOpen(false)}>
			<Select placeholder="Chọn CLB mới" style={{ width: '100%' }} value={moveTarget} onChange={(v) => setMoveTarget(v)} options={clubs.map((c) => ({ value: c.id, label: c.name }))} />
		</Modal>
		</>
	);
};

export default QuanLiCLB;
